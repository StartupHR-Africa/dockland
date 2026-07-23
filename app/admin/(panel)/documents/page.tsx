import Link from 'next/link';
import { count, desc, eq, sum } from 'drizzle-orm';
import { Plus, Pencil, FileText, Download } from 'lucide-react';
import { db } from '@/lib/db';
import { documents, purchases } from '@/lib/db/schema';
import { deleteDocument } from '../../actions';
import DeleteButton from './DeleteButton';

export const dynamic = 'force-dynamic';

export default async function AdminDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; updated?: string }>;
}) {
  const { created, updated } = await searchParams;

  const rows = await db
    .select({
      id: documents.id,
      title: documents.title,
      category: documents.category,
      type: documents.type,
      price: documents.price,
      fileName: documents.fileName,
      createdAt: documents.createdAt,
      sales: count(purchases.id),
      revenue: sum(purchases.amount),
    })
    .from(documents)
    .leftJoin(purchases, eq(purchases.documentId, documents.id))
    .groupBy(documents.id)
    .orderBy(desc(documents.createdAt));

  return (
    <div>
      <div className="bg-white border-b border-gray-200">
        <div className="px-8 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Documents</h1>
            <p className="text-gray-500 text-sm mt-1">
              {rows.length} document{rows.length !== 1 ? 's' : ''} in the store
            </p>
          </div>
          <Link
            href="/admin/documents/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand text-white rounded-xl text-sm font-semibold hover:bg-brand-dark transition-colors"
          >
            <Plus className="w-4 h-4" />
            Upload Document
          </Link>
        </div>
      </div>

      <div className="px-8 py-8">
        {(created || updated) && (
          <div className="mb-6 px-4 py-3 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm">
            Document {created ? 'published' : 'updated'} successfully.
          </div>
        )}

        {rows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 px-6 py-16 text-center">
            <div className="w-14 h-14 bg-brand/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <FileText className="w-7 h-7 text-brand" />
            </div>
            <p className="text-gray-500 font-medium mb-1">No documents yet</p>
            <p className="text-gray-400 text-sm mb-6">Upload your first document to open the store.</p>
            <Link
              href="/admin/documents/new"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand text-white rounded-xl font-medium hover:bg-brand-dark transition-colors"
            >
              <Plus className="w-4 h-4" />
              Upload Document
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-6 py-4 font-medium">Document</th>
                  <th className="px-4 py-4 font-medium">Category</th>
                  <th className="px-4 py-4 font-medium">Price</th>
                  <th className="px-4 py-4 font-medium">Sales</th>
                  <th className="px-4 py-4 font-medium">Revenue</th>
                  <th className="px-4 py-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rows.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50/50">
                    <td className="px-6 py-4">
                      <p className="font-medium text-gray-900">{doc.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {doc.type === 'bundle' ? 'Bundle' : 'Single'} ·{' '}
                        {doc.fileName ?? 'no file'}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-gray-600">{doc.category}</td>
                    <td className="px-4 py-4 text-gray-900 font-medium">
                      ${Number(doc.price).toFixed(2)}
                    </td>
                    <td className="px-4 py-4 text-gray-600">{doc.sales}</td>
                    <td className="px-4 py-4 text-gray-600">
                      ${Number(doc.revenue ?? 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <a
                          href={`/api/download?document_id=${doc.id}`}
                          title="Download file"
                          className="p-2 rounded-lg text-gray-400 hover:text-brand hover:bg-brand/5 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <Link
                          href={`/admin/documents/${doc.id}/edit`}
                          title="Edit"
                          className="p-2 rounded-lg text-gray-400 hover:text-brand hover:bg-brand/5 transition-colors"
                        >
                          <Pencil className="w-4 h-4" />
                        </Link>
                        <DeleteButton
                          id={doc.id}
                          title={doc.title}
                          sales={doc.sales}
                          action={deleteDocument}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
