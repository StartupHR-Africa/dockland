import { count, desc, eq, sum } from 'drizzle-orm';
import { Receipt } from 'lucide-react';
import { db } from '@/lib/db';
import { documents, purchases } from '@/lib/db/schema';

export const dynamic = 'force-dynamic';

export default async function AdminSalesPage() {
  const [rows, [totals]] = await Promise.all([
    db
      .select({
        id: purchases.id,
        buyerEmail: purchases.buyerEmail,
        amount: purchases.amount,
        createdAt: purchases.createdAt,
        title: documents.title,
        category: documents.category,
      })
      .from(purchases)
      .innerJoin(documents, eq(purchases.documentId, documents.id))
      .orderBy(desc(purchases.createdAt)),
    db.select({ revenue: sum(purchases.amount), sales: count(purchases.id) }).from(purchases),
  ]);

  return (
    <div>
      <div className="bg-white border-b border-gray-200">
        <div className="px-8 py-6">
          <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
          <p className="text-gray-500 text-sm mt-1">
            {totals.sales} purchase{Number(totals.sales) !== 1 ? 's' : ''} · $
            {Number(totals.revenue ?? 0).toFixed(2)} total revenue
          </p>
        </div>
      </div>

      <div className="px-8 py-8">
        {rows.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 px-6 py-16 text-center">
            <div className="w-14 h-14 bg-brand/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Receipt className="w-7 h-7 text-brand" />
            </div>
            <p className="text-gray-500 font-medium mb-1">No sales yet</p>
            <p className="text-gray-400 text-sm">
              Every completed Stripe checkout will show up here with the buyer&apos;s email.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                  <th className="px-6 py-4 font-medium">Buyer</th>
                  <th className="px-4 py-4 font-medium">Document</th>
                  <th className="px-4 py-4 font-medium">Category</th>
                  <th className="px-4 py-4 font-medium">Amount</th>
                  <th className="px-4 py-4 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {rows.map((sale) => (
                  <tr key={sale.id} className="hover:bg-gray-50/50">
                    <td className="px-6 py-4 text-gray-900 font-medium">{sale.buyerEmail}</td>
                    <td className="px-4 py-4 text-gray-600">{sale.title}</td>
                    <td className="px-4 py-4 text-gray-500">{sale.category}</td>
                    <td className="px-4 py-4 text-gray-900 font-medium">
                      ${Number(sale.amount).toFixed(2)}
                    </td>
                    <td className="px-4 py-4 text-gray-500">
                      {sale.createdAt?.toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}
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
