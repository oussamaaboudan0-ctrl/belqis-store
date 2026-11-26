import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isValidObjectId } from 'mongoose';
import { ArrowLeft, Download } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import { toOrderDTO } from '@/lib/data';
import Order from '@/models/Order';
import { STATUS_LABELS } from '@/lib/order-status';
import { formatDate, formatPrice } from '@/lib/utils';
import { OrderStatusBadge } from '@/components/admin/OrderStatusBadge';
import { OrderActions } from '@/components/admin/OrderActions';

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  if (!isValidObjectId(params.id)) notFound();
  await connectDB();
  const doc = await Order.findById(params.id).lean();
  if (!doc) notFound();
  const o = toOrderDTO(doc);

  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Retour aux commandes
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-mono text-3xl font-semibold">{o.orderNumber}</h1>
          <p className="text-sm text-ink-muted">Passée le {formatDate(o.createdAt, 'fr', true)}</p>
        </div>
        <div className="flex items-center gap-3">
          <OrderStatusBadge status={o.status} />
          <a href={`/api/admin/orders/export?id=${o.id}`} className="btn-gold btn-sm" download>
            <Download className="h-3.5 w-3.5" /> Exporter
          </a>
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          <section className="card overflow-hidden">
            <h2 className="p-6 pb-3 font-serif text-2xl font-semibold">Produits commandés</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-cream-100 text-[11px] uppercase tracking-wider text-ink-muted">
                  <tr>
                    {['Produit', 'Taille', 'Couleur', 'Qté', 'Prix', 'Sous-total'].map((h) => (
                      <th key={h} className="px-4 py-2.5 text-start font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {o.items.map((i, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-14 w-11 shrink-0 overflow-hidden bg-cream-100">
                            {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                          </div>
                          <div>
                            <p className="font-medium">{i.productName}</p>
                            {i.sku && <p className="font-mono text-xs text-ink-muted">{i.sku}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">{i.size}</td>
                      <td className="px-4 py-3">{i.color}</td>
                      <td className="px-4 py-3">{i.quantity}</td>
                      <td className="px-4 py-3">{formatPrice(i.unitPrice, 'fr')}</td>
                      <td className="px-4 py-3 font-medium">{formatPrice(i.subtotal, 'fr')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="space-y-2 border-t border-cream-200 p-6 text-sm">
              <div className="flex justify-between">
                <dt>Sous-total</dt>
                <dd>{formatPrice(o.subtotal, 'fr')}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Livraison</dt>
                <dd>{o.deliveryFee === 0 ? 'Gratuite' : formatPrice(o.deliveryFee, 'fr')}</dd>
              </div>
              <div className="flex justify-between text-base font-bold">
                <dt>Total</dt>
                <dd>{formatPrice(o.total, 'fr')}</dd>
              </div>
              <div className="flex justify-between text-ink-muted">
                <dt>Paiement</dt>
                <dd>Paiement à la livraison (COD)</dd>
              </div>
            </dl>
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-serif text-2xl font-semibold">Livraison</h2>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="label">Client</dt>
                <dd>{o.customer.fullName}</dd>
              </div>
              <div>
                <dt className="label">Téléphone</dt>
                <dd dir="ltr" className="text-start">
                  <a href={`tel:${o.customer.phone}`} className="hover:text-gold-dark">
                    {o.customer.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="label">Ville</dt>
                <dd>{o.customer.city}</dd>
              </div>
              <div>
                <dt className="label">Adresse</dt>
                <dd>{o.customer.address}</dd>
              </div>
              {o.notes && (
                <div className="sm:col-span-2">
                  <dt className="label">Remarque du client</dt>
                  <dd className="whitespace-pre-line bg-cream-100 p-3">{o.notes}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="card p-6">
            <h2 className="mb-4 font-serif text-2xl font-semibold">Historique</h2>
            <ol className="space-y-3 text-sm">
              {[...o.statusHistory].reverse().map((h, i) => (
                <li key={i} className="flex items-center justify-between gap-3 border-b border-cream-100 pb-2">
                  <span className="font-medium">{STATUS_LABELS[h.status]}</span>
                  <span className="text-xs text-ink-muted">
                    {formatDate(h.at, 'fr', true)} · {h.by ?? '—'}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <OrderActions orderId={o.id} status={o.status} internalNotes={o.internalNotes} />
      </div>
    </div>
  );
}
