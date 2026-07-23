import { eq, sql } from 'drizzle-orm';
import type Stripe from 'stripe';
import { db } from '@/lib/db';
import { purchases, documents } from '@/lib/db/schema';
import { isUuid } from '@/lib/validation';

export type RecordResult =
  | { status: 'recorded'; documentId: string }
  | { status: 'duplicate'; documentId: string }
  | { status: 'ignored'; reason: 'unpaid' | 'malformed' | 'unknown-document' };

/**
 * The single place a purchase becomes a database row. Both the Stripe webhook
 * and the success page call this — whichever arrives first wins, and the
 * unique constraint on stripe_session_id makes the loser a no-op.
 *
 * Never throws on bad input: a deleted document or tampered metadata would
 * otherwise surface as a 500, which makes Stripe retry the webhook forever
 * and shows a paying buyer an error page.
 */
export async function recordPurchase(session: Stripe.Checkout.Session): Promise<RecordResult> {
  const documentId = session.metadata?.documentId;
  const buyerEmail = session.customer_details?.email;

  if (session.payment_status !== 'paid') return { status: 'ignored', reason: 'unpaid' };
  if (!isUuid(documentId) || !buyerEmail) return { status: 'ignored', reason: 'malformed' };

  const [doc] = await db
    .select({ id: documents.id })
    .from(documents)
    .where(eq(documents.id, documentId));
  if (!doc) return { status: 'ignored', reason: 'unknown-document' };

  const inserted = await db
    .insert(purchases)
    .values({
      buyerEmail,
      documentId,
      amount: String((session.amount_total ?? 0) / 100),
      stripeSessionId: session.id,
    })
    .onConflictDoNothing({ target: purchases.stripeSessionId })
    .returning({ id: purchases.id });

  if (inserted.length === 0) return { status: 'duplicate', documentId };

  // Only bump the sales counter for a genuinely new purchase.
  await db
    .update(documents)
    .set({ downloads: sql`${documents.downloads} + 1` })
    .where(eq(documents.id, documentId));

  return { status: 'recorded', documentId };
}

/** The document behind a paid checkout session, or null if there is no purchase. */
export async function findPurchasedDocument(stripeSessionId: string) {
  const [row] = await db
    .select({ title: documents.title, fileName: documents.fileName })
    .from(purchases)
    .innerJoin(documents, eq(purchases.documentId, documents.id))
    .where(eq(purchases.stripeSessionId, stripeSessionId));
  return row ?? null;
}
