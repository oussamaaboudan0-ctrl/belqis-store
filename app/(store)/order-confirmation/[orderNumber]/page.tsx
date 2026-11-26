import Link from '@/components/ui/LocLink';
import { CheckCircle2 } from 'lucide-react';
import type { Metadata } from 'next';
import { getOrderByNumber, getSettings } from '@/lib/data';
import { getLocale, getT } from '@/lib/i18n';
import { formatPrice } from '@/lib/utils';
import { cld } from '@/lib/images';

// Private page (contains customer data): never indexed, links not followed.
export async function generateMetadata(): Promise<Metadata> {
  const t = getT(getLocale());
  return { title: t('seo.confirm.title'), robots: { index: false, follow: false, noarchive: true } };
}

export default async function OrderConfirmationPage({ params }: { params: { orderNumber: string } }) {
  const locale = getLocale();
  const t = getT(locale);
  const [order, settings] = await Promise.all([getOrderByNumber(params.orderNumber.toUpperCase()), getSettings()]);

  if (!order) {
    return (
      <div className="container-page py-24 text-center">
        <p className="font-serif text-3xl">{t('confirm.notFound')}</p>
        <Link href="/" className="btn-primary mt-8">
          {t('confirm.backHome')}
        </Link>
      </div>
    );
  }

  const fmt = (n: number) => formatPrice(n, locale, settings.currency);

  return (
    <div className="container-page max-w-3xl py-16">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-16 w-16 text-gold" strokeWidth={1.2} />
        <h1 className="mt-6 font-serif text-4xl font-semibold sm:text-5xl">{t('confirm.title')}</h1>
        <p className="mx-auto mt-4 max-w-md text-ink-muted">{t('confirm.text')}</p>
        <div className="mt-8 inline-block border border-gold bg-white px-8 py-4">
          <p className="text-[11px] uppercase tracking-[0.25em] text-ink-muted">{t('confirm.reference')}</p>
          <p dir="ltr" className="mt-1 font-mono text-xl font-bold tracking-widest">
            {order.orderNumber}
          </p>
        </div>
      </div>

      <section className="card mt-12 p-6">
        <h2 className="mb-4 font-serif text-2xl font-semibold">{t('confirm.summary')}</h2>
        <ul className="divide-y divide-cream-200">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex gap-4 py-4">
              <div className="h-20 w-16 shrink-0 overflow-hidden bg-cream-100">
                {i.image && <img src={cld(i.image, { w: 160 })} alt={i.productName} width={64} height={80} loading="lazy" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{i.productName}</p>
                <p className="text-sm text-ink-muted">
                  {i.color} · {i.size} · ×{i.quantity}
                </p>
              </div>
              <p className="font-medium">{fmt(i.subtotal)}</p>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-cream-200 pt-4 text-sm">
          <div className="flex justify-between">
            <dt>{t('cart.subtotal')}</dt>
            <dd>{fmt(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('cart.delivery')}</dt>
            <dd>{order.deliveryFee === 0 ? t('cart.free') : fmt(order.deliveryFee)}</dd>
          </div>
          <div className="flex justify-between text-base font-bold">
            <dt>{t('cart.total')}</dt>
            <dd>{fmt(order.total)}</dd>
          </div>
        </dl>
        <p className="mt-5 bg-cream-100 px-4 py-3 text-sm">💵 {t('confirm.payment')} — {t('checkout.codNote')}</p>
        <p className="mt-4 text-sm text-ink-muted">
          {order.customer.fullName} · {order.customer.city}
        </p>
      </section>

      <div className="mt-10 text-center">
        <Link href="/catalogue" className="btn-primary">
          {t('cart.continue')}
        </Link>
      </div>
    </div>
  );
}
