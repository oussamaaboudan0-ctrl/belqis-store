import Link from 'next/link';
import { Download, Eye, Search } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import { buildOrderFilter } from '@/lib/orders-query';
import { toOrderDTO } from '@/lib/data';
import Order, { ORDER_STATUSES } from '@/models/Order';
import { STATUS_LABELS } from '@/lib/order-status';
import { formatDate, formatPrice } from '@/lib/utils';
import { OrderStatusBadge } from '@/components/admin/OrderStatusBadge';

const PAGE_SIZE = 20;
type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

export default async function OrdersPage({ searchParams }: { searchParams: SP }) {
  const q = one(searchParams.q);
  const status = one(searchParams.status);
  const from = one(searchParams.from);
  const to = one(searchParams.to);
  const page = Math.max(1, Number(one(searchParams.page)) || 1);

  await connectDB();
  const filter = buildOrderFilter({ q, status, from, to });
  const [docs, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Order.countDocuments(filter),
  ]);
  const orders = docs.map(toOrderDTO);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const base = new URLSearchParams();
  if (q) base.set('q', q);
  if (status) base.set('status', status);
  if (from) base.set('from', from);
  if (to) base.set('to', to);
  const exportHref = `/api/admin/orders/export?${base.toString()}`;
  const pageHref = (p: number) => {
    const sp = new URLSearchParams(base);
    if (p > 1) sp.set('page', String(p));
    return `/admin/orders?${sp.toString()}`;
  };
  const filtered = Boolean(q || status || from || to);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-semibold">Commandes</h1>
          <p className="text-sm text-ink-muted">{total} commande{total > 1 ? 's' : ''}{filtered ? ' (filtrées)' : ''}</p>
        </div>
        <a href={exportHref} className="btn-gold" download>
          <Download className="h-4 w-4" /> {filtered ? 'Exporter la sélection (Excel)' : 'Exporter tout (Excel)'}
        </a>
      </div>

      <form method="get" className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input name="q" defaultValue={q} placeholder="Nom, téléphone ou référence…" className="input !ps-10" />
        </div>
        <select name="status" defaultValue={status} className="input">
          <option value="">Tous les statuts</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <input type="date" name="from" defaultValue={from} className="input" aria-label="Du" />
        <input type="date" name="to" defaultValue={to} className="input" aria-label="Au" />
        <div className="flex gap-2">
          <button className="btn-primary">Filtrer</button>
          {filtered && (
            <Link href="/admin/orders" className="btn-outline">
              Réinit.
            </Link>
          )}
        </div>
      </form>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[960px] text-sm">
          <thead className="border-b border-cream-200 bg-cream-100 text-start text-[11px] uppercase tracking-wider text-ink-muted">
            <tr>
              {['Référence', 'Client', 'Ville', 'Date', 'Produits', 'Total', 'Paiement', 'Statut', ''].map((h) => (
                <th key={h} className="px-4 py-3 text-start font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {orders.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-12 text-center text-ink-muted">
                  Aucune commande trouvée.
                </td>
              </tr>
            )}
            {orders.map((o) => (
              <tr key={o.id} className="align-top hover:bg-cream-50">
                <td className="px-4 py-3 font-mono font-medium">
                  <Link href={`/admin/orders/${o.id}`} className="hover:text-gold-dark">
                    {o.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  {o.customer.fullName}
                  <p dir="ltr" className="text-start text-xs text-ink-muted">
                    {o.customer.phone}
                  </p>
                </td>
                <td className="px-4 py-3">{o.customer.city}</td>
                <td className="whitespace-nowrap px-4 py-3">{formatDate(o.createdAt, 'fr', true)}</td>
                <td className="max-w-[240px] px-4 py-3 text-xs">
                  {o.items.map((i, idx) => (
                    <p key={idx} className="truncate">
                      {i.quantity}× {i.productName} <span className="text-ink-muted">({i.size}/{i.color})</span>
                    </p>
                  ))}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-medium">{formatPrice(o.total, 'fr')}</td>
                <td className="px-4 py-3">COD</td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={o.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-3">
                  <div className="flex gap-1">
                    <Link href={`/admin/orders/${o.id}`} className="btn-outline btn-sm" title="Voir">
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                    <a
                      href={`/api/admin/orders/export?id=${o.id}`}
                      className="btn-outline btn-sm"
                      title="Exporter cette commande"
                      download
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-ink-muted">
            Page {page} / {pages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={pageHref(page - 1)} className="btn-outline btn-sm">
                Précédent
              </Link>
            )}
            {page < pages && (
              <Link href={pageHref(page + 1)} className="btn-outline btn-sm">
                Suivant
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
