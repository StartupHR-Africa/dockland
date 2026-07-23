import Link from 'next/link';
import { FileText, Download } from 'lucide-react';
import type { HRDocument, DocumentCategory } from '@/types';

const CATEGORY_COLORS: Record<DocumentCategory, string> = {
  'Policies/Policy templates': 'bg-blue-50 text-blue-700',
  'Performance Appraisal/Mgt': 'bg-orange-50 text-orange-700',
  'Onboarding': 'bg-yellow-50 text-yellow-700',
  'Employee Contracts': 'bg-red-50 text-red-700',
  'Benefits': 'bg-pink-50 text-pink-700',
  'Retention': 'bg-purple-50 text-purple-700',
  'Handbook': 'bg-teal-50 text-teal-700',
  'Code of Conduct': 'bg-gray-100 text-gray-700',
};

export default function DocumentCard({ doc }: { doc: HRDocument }) {
  return (
    <Link href={`/documents/${doc.id}`} className="group block">
      <div className="bg-white border border-gray-200 rounded-xl p-5 h-full flex flex-col hover:shadow-md hover:border-brand/40 transition-all duration-200">
        {/* Top row */}
        <div className="flex items-start justify-between mb-4">
          <div className="w-10 h-10 bg-brand/10 rounded-lg flex items-center justify-center flex-shrink-0">
            <FileText className="w-5 h-5 text-brand" />
          </div>
          <span
            className={`text-xs font-medium px-2.5 py-1 rounded-full ${
              CATEGORY_COLORS[doc.category] ?? 'bg-gray-100 text-gray-700'
            }`}
          >
            {doc.category}
          </span>
        </div>

        {/* Title & description */}
        <h3 className="font-semibold text-gray-900 mb-1.5 line-clamp-2 group-hover:text-brand transition-colors flex-grow">
          {doc.title}
        </h3>
        <p className="text-sm text-gray-500 mb-5 line-clamp-2">{doc.description}</p>

        {/* Footer */}
        <div className="mt-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-xs text-gray-400">
              <Download className="w-3.5 h-3.5" />
              <span>{doc.downloads.toLocaleString()}</span>
            </div>
            <span className="text-lg font-bold text-brand">${doc.price.toFixed(2)}</span>
          </div>
          <p className="text-xs text-gray-400 mt-1.5">by {doc.seller_name}</p>
        </div>
      </div>
    </Link>
  );
}
