import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getStripe } from '@/lib/stripe';
import { db } from '@/lib/db';
import { documents } from '@/lib/db/schema';
import { isUuid } from '@/lib/validation';

export async function POST(req: NextRequest) {
  let documentId: unknown;
  try {
    ({ documentId } = await req.json());
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!isUuid(documentId)) {
    return NextResponse.json({ error: 'Invalid document id' }, { status: 400 });
  }

  // Price and title always come from the database, never from the client.
  const [doc] = await db
    .select({
      id: documents.id,
      title: documents.title,
      price: documents.price,
      fileUrl: documents.fileUrl,
    })
    .from(documents)
    .where(eq(documents.id, documentId));

  if (!doc) {
    return NextResponse.json({ error: 'Document not found' }, { status: 404 });
  }

  // Never take money for something the buyer can't then download.
  if (!doc.fileUrl) {
    return NextResponse.json({ error: 'Document is not available for purchase' }, { status: 409 });
  }

  const session = await getStripe().checkout.sessions.create({
    payment_method_types: ['card'],
    mode: 'payment',
    line_items: [
      {
        price_data: {
          currency: 'usd',
          product_data: {
            name: doc.title,
            description: 'HR document from Doculand',
          },
          unit_amount: Math.round(Number(doc.price) * 100),
        },
        quantity: 1,
      },
    ],
    metadata: { documentId: doc.id },
    success_url: `${process.env.NEXT_PUBLIC_BASE_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.NEXT_PUBLIC_BASE_URL}/documents/${doc.id}`,
  });

  return NextResponse.json({ url: session.url });
}
