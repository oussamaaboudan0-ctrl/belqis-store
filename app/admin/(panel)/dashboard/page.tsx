import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import { getSettings } from '@/lib/data';
import { getDashboardStats } from '@/lib/stats';
import { ORDER_STATUSES } from '@/models/Order';
import { STATUS_LABELS } from '@/lib/order-status';
import { formatDate, formatPrice } from '@/lib/utils';
import { StatCard } from '@/components/admin/StatCard';
import { SalesChart } from '@/components/admin/SalesChart';
import { OrderStatusBadge } from '@/components/admin/OrderStatusBadge';

export default async function DashboardPage() {
  const settings = await getSettings();
  const stats = await getDashboardStats(settings.lowStockThreshold);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-semibold">Tableau de bord</h1>
        <p className="text-sm text-ink-muted">Vue d’ensemble de votre boutique.</p>
      </div>

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Commandes" value={stats.totalOrders} />
        <StatCard label="Chiffre d’affaires" value={formatPrice(stats.totalRevenue, 'fr')} hint="Hors commandes annulées" tone="gold" />
        <StatCard label="Produits" value={stats.totalProducts} hint={`${stats.activeProducts} actifs`} />
        <StatCard label="Stock faible" value={stats.lowStock.length} hint={`≤ ${settings.lowStockThreshold} unités`} tone="warn" />
      </section>

      <section className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`/admin/orders?status=${s}`}
            className="card p-4 transition hover:border-gold"
          >
            <p className="text-[11px] uppercase tracking-wider text-ink-muted">{STATUS_LABELS[s]}</p>
            <p className="mt-1 font-serif text-2xl font-semibold tabular-nums">{stats.byStatus[s]}</p>
          </Link>
        ))}
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-serif text-2xl font-semibold">Ventes</h2>
        <SalesChart data={stats.daily} />
      </section>

      <div className="grid gap-8 xl:grid-cols-[2fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between p-6 pb-3">
            <h2 className="font-serif text-2xl font-semibold">Dernières commandes</h2>
            <Link href="/admin/orders" className="text-sm underline underline-offset-4 hover:text-gold-dark">
              Tout voir
            </Link>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="p-6 text-sm text-ink-muted">Aucune commande pour le moment.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <tbody className="divide-y divide-cream-200">
                  {stats.recentOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-cream-50">
                      <td className="px-6 py-3">
                        <Link href={`/admin/orders/${o.id}`} className="font-mono font-medium hover:text-gold-dark">
                          {o.orderNumber}
                        </Link>
                        <p className="text-xs text-ink-muted">{formatDate(o.createdAt, 'fr', true)}</p>
                      </td>
                      <td className="px-3 py-3">
                        {o.customer.fullName}
                        <p className="text-xs text-ink-muted">{o.customer.city}</p>
                      </td>
                      <td className="px-3 py-3 font-medium">{formatPrice(o.total, 'fr')}</td>
                      <td className="px-6 py-3 text-end">
                        <OrderStatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl font-semibold">
            <AlertTriangle className="h-5 w-5 text-sale" /> Stock faible
          </h2>
          {stats.lowStock.length === 0 ? (
            <p className="text-sm text-ink-muted">Tous les stocks sont suffisants.</p>
          ) : (
            <ul className="divide-y divide-cream-200 text-sm">
              {stats.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Link href={`/admin/products/${p.id}`} className="truncate hover:text-gold-dark">
                    {p.name}
                  </Link>
                  <span className={p.stock === 0 ? 'badge bg-red-100 text-red-800' : 'badge bg-amber-100 text-amber-800'}>
                    {p.stock === 0 ? 'Rupture' : `${p.stock} restant${p.stock > 1 ? 's' : ''}`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
