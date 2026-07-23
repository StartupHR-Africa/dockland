import Link from 'next/link';
import { count, countDistinct, desc, eq, sum } from 'drizzle-orm';
import { DollarSign, Receipt, Files, Users, ArrowRight, Plus } from 'lucide-react';
import { db } from '@/lib/db';
import { documents, purchases } from '@/lib/db/schema';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const [[totals], [docCount], recentSales] = await Promise.all([
    db
      .select({
        revenue: sum(purchases.amount),
        sales: count(purchases.id),
        buyers: countDistinct(purchases.buyerEmail),
      })
      .from(purchases),
    db.select({ value: count(documents.id) }).from(documents),
    db
      .select({
        id: purchases.id,
        buyerEmail: purchases.buyerEmail,
        amount: purchases.amount,
        createdAt: purchases.createdAt,
        title: documents.title,
      })
      .from(purchases)
      .innerJoin(documents, eq(purchases.documentId, documents.id))
      .orderBy(desc(purchases.createdAt))
      .limit(8),
  ]);

  const stats = [
    {
      label: 'Total Revenue',
      value: `$${Number(totals.revenue ?? 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'bg-green-50 text-green-600',
    },
    {
      label: 'Total Sales',
      value: String(totals.sales),
      icon: Receipt,
      color: 'bg-brand/10 text-brand',
    },
    {
      label: 'Documents Listed',
      value: String(docCount.value),
      icon: Files,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      label: 'Unique Buyers',
      value: String(totals.buyers),
      icon: Users,
      color: 'bg-purple-50 text-purple-600',
    },
  ];

  return (
    <div>
      <div className="bg-white border-b border-gray-200">
        <div className="px-8 py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">Doculand store overview</p>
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

      <div className="px-8 py-8 space-y-8">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-sm text-gray-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="font-semibold text-gray-900">Recent Sales</h2>
            <Link
              href="/admin/sales"
              className="text-sm text-brand hover:text-brand-dark font-medium flex items-center gap-1"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentSales.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-gray-500 font-medium mb-1">No sales yet</p>
              <p className="text-gray-400 text-sm">
                Purchases will appear here as soon as buyers check out.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-50">
              {recentSales.map((sale) => (
                <div key={sale.id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">{sale.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5 truncate">{sale.buyerEmail}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-semibold text-gray-900 text-sm">
                      ${Number(sale.amount).toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {sale.createdAt?.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
