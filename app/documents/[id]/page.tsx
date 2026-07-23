import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  FileText,
  Download,
  ArrowLeft,
  Shield,
  Star,
  CheckCircle2,
} from 'lucide-react';
import { getDocumentById, getAllDocuments } from '@/lib/documents';
import DocumentCard from '@/components/DocumentCard';
import BuyButton from './BuyButton';

export const dynamic = 'force-dynamic';

export default async function DocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const doc = await getDocumentById(id);

  if (!doc) notFound();

  const related = (await getAllDocuments())
    .filter((d) => d.id !== doc.id && d.category === doc.category)
    .slice(0, 3);

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Back link */}
        <Link
          href="/browse"
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-brand mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to marketplace
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ─── Main content ─── */}
          <div className="lg:col-span-2 space-y-6">
            {/* Preview card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-10 flex items-center justify-center min-h-64">
              <div className="text-center">
                <div className="w-20 h-20 bg-brand/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-10 h-10 text-brand" />
                </div>
                <p className="text-sm text-gray-400">Preview not available</p>
                <p className="text-xs text-gray-300 mt-1">Purchase to download the full document</p>
              </div>
            </div>

            {/* Details */}
            <div className="bg-white rounded-2xl border border-gray-200 p-8">
              <span className="inline-block text-xs font-medium px-3 py-1 rounded-full bg-brand/10 text-brand mb-4">
                {doc.category}
              </span>
              <h1 className="text-2xl font-bold text-gray-900 mb-3">{doc.title}</h1>
              <p className="text-gray-600 leading-relaxed mb-6">{doc.description}</p>

              <div className="flex items-center gap-6 text-sm text-gray-400 border-t border-gray-100 pt-6">
                <div className="flex items-center gap-1.5">
                  <Download className="w-4 h-4" />
                  <span>{doc.downloads.toLocaleString()} downloads</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  <span>4.8 rating</span>
                </div>
                <span>by {doc.seller_name}</span>
              </div>
            </div>

            {/* What's included */}
            <div className="bg-white rounded-2xl border border-gray-200 p-8">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">What&apos;s included</h2>
              <ul className="space-y-3">
                {[
                  'Fully editable Word (.docx) file',
                  'Ready-to-use immediately after download',
                  'Written for African workplace contexts',
                  'Covers current HR best practices',
                  'One-time purchase — yours to keep',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-3 text-gray-700 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-brand flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ─── Purchase sidebar ─── */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 sticky top-24 space-y-5">
              <div>
                <p className="text-3xl font-bold text-brand">${doc.price.toFixed(2)}</p>
                <p className="text-sm text-gray-400 mt-1">One-time purchase</p>
              </div>

              <BuyButton documentId={doc.id} />

              <div className="flex items-start gap-3 bg-gray-50 rounded-xl p-4">
                <Shield className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-gray-700">Secure checkout</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Payments processed by Stripe. Your financial data is never stored on our servers.
                  </p>
                </div>
              </div>

              <div className="text-xs text-gray-400 text-center">
                Instant download after payment
              </div>
            </div>
          </div>
        </div>

        {/* Related documents */}
        {related.length > 0 && (
          <div className="mt-14">
            <h2 className="text-xl font-bold text-gray-900 mb-6">
              More in {doc.category}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              {related.map((r) => (
                <DocumentCard key={r.id} doc={r} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
