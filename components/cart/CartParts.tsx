'use client';

import { useCart } from './CartProvider';
import { useI18n } from '@/components/layout/I18nProvider';
import { cn, formatPrice } from '@/lib/utils';

export function ZoneSelector() {
  const { zone, setZone, config } = useCart();
  const { t, locale } = useI18n();
  const options = [
    { value: 'primary' as const, label: config.primaryCity, fee: config.deliveryFeePrimary },
    { value: 'other' as const, label: t('cart.otherCity'), fee: config.deliveryFeeOther },
  ];
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={t('cart.zone')}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={zone === o.value}
          onClick={() => setZone(o.value)}
          className={cn(
            'border px-3 py-3 text-sm transition',
            zone === o.value ? 'border-ink bg-ink text-white' : 'border-cream-200 bg-white hover:border-ink',
          )}
        >
          {o.label} · {formatPrice(o.fee, locale, config.currency)}
        </button>
      ))}
    </div>
  );
}

export function FreeDeliveryHint() {
  const { subtotal, config } = useCart();
  const { t, locale } = useI18n();
  if (config.freeDeliveryThreshold <= 0 || subtotal <= 0) return null;
  const left = config.freeDeliveryThreshold - subtotal;
  return (
    <p className="bg-cream-100 px-3 py-2.5 text-sm">
      {left > 0
        ? t('cart.freeLeft', { amount: formatPrice(left, locale, config.currency) })
        : t('cart.freeReached')}{' '}
      🚚
    </p>
  );
}

export function OrderTotals() {
  const { subtotal, deliveryFee, total, config } = useCart();
  const { t, locale } = useI18n();
  const fmt = (n: number) => formatPrice(n, locale, config.currency);
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt>{t('cart.subtotal')}</dt>
        <dd>{fmt(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt>{t('cart.delivery')}</dt>
        <dd>{deliveryFee === 0 ? t('cart.free') : fmt(deliveryFee)}</dd>
      </div>
      <div className="flex justify-between border-t border-cream-200 pt-3 text-base font-bold">
        <dt>{t('cart.total')}</dt>
        <dd>{fmt(total)}</dd>
      </div>
    </dl>
  );
}
