import Link from 'next/link';
import { CheckCircle2, Download, ArrowRight, XCircle } from 'lucide-react';
import { getStripe } from '@/lib/stripe';
import { recordPurchase, findPurchasedDocument } from '@/lib/purchases';

export const dynamic = 'force-dynamic';

async function findOrRecordPurchase(sessionId: string) {
  const existing = await findPurchasedDocument(sessionId);
  if (existing) return existing;

  // The webhook may not have landed yet — verify with Stripe directly and
  // record it ourselves. recordPurchase is idempotent, so whichever of the
  // two arrives second is a no-op.
  let session;
  try {
    session = await getStripe().checkout.sessions.retrieve(sessionId);
  } catch {
    return null;
  }

  const result = await recordPurchase(session);
  if (result.status === 'ignored') return null;

  return findPurchasedDocument(sessionId);
}

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { session_id: sessionId } = await searchParams;
  const purchase = sessionId ? await findOrRecordPurchase(sessionId) : null;

  if (!purchase) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-md w-full shadow-sm">
          <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-5">
            <XCircle className="w-9 h-9 text-red-500" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Purchase Not Found</h1>
          <p className="text-gray-500 text-sm leading-relaxed mb-8">
            We couldn&apos;t verify a completed payment for this link. If you were charged,
            contact support with your Stripe receipt.
          </p>
          <Link
            href="/browse"
            className="w-full py-3.5 border border-gray-200 text-gray-700 font-medium rounded-xl hover:border-brand/40 transition-colors flex items-center justify-center gap-2"
          >
            Browse Documents
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center max-w-md w-full shadow-sm">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-9 h-9 text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Payment Successful!</h1>
        <p className="text-gray-500 text-sm leading-relaxed mb-8">
          Your purchase of <span className="font-medium text-gray-700">{purchase.title}</span> is
          confirmed. Download it below — and keep this page&apos;s link, it stays valid for
          re-downloads.
        </p>
        <div className="flex flex-col gap-3">
          <a
            href={`/api/download?session_id=${encodeURIComponent(sessionId!)}`}
            className="w-full py-3.5 bg-brand hover:bg-brand-dark text-white font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Download Document
          </a>
          <Link
            href="/browse"
            className="w-full py-3.5 border border-gray-200 text-gray-700 font-medium rounded-xl hover:border-brand/40 transition-colors flex items-center justify-center gap-2"
          >
            Browse More Documents
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
