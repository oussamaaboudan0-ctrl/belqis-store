'use client';

import Link from '@/components/ui/LocLink';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useCart } from './CartProvider';
import { FreeDeliveryHint, OrderTotals, ZoneSelector } from './CartParts';
import { useI18n } from '@/components/layout/I18nProvider';
import { formatPrice } from '@/lib/utils';
import { cld } from '@/lib/images';

export function CartView() {
  const { items, hydrated, updateQuantity, removeItem, config } = useCart();
  const { t, locale } = useI18n();

  if (!hydrated) return <div className="h-64 animate-pulse bg-cream-100" />;

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center py-20 text-center">
        <ShoppingBag className="h-14 w-14 text-gold" strokeWidth={1.2} />
        <p className="mt-6 font-serif text-2xl">{t('cart.empty')}</p>
        <Link href="/catalogue" className="btn-primary mt-8">
          {t('cart.continue')}
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
      <ul className="divide-y divide-cream-200 border-y border-cream-200">
        {items.map((item) => (
          <li key={item.key} className="flex gap-4 py-5">
            <Link href={`/product/${item.slug}`} className="h-32 w-24 shrink-0 overflow-hidden bg-cream-100">
              {item.image && (
                <img
                  src={cld(item.image, { w: 200 })}
                  alt={item.name}
                  width={96}
                  height={128}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              )}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/product/${item.slug}`} className="line-clamp-2 font-medium hover:text-gold-dark">
                    {item.name}
                  </Link>
                  <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
                    <span className="inline-block h-3.5 w-3.5 rounded-full border border-black/15" style={{ backgroundColor: item.colorHex }} />
                    {item.color} · {item.size}
                  </p>
                </div>
                <button
                  onClick={() => removeItem(item.key)}
                  className="p-1 text-ink-muted transition hover:text-sale"
                  aria-label={t('cart.remove')}
                  title={t('cart.remove')}
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-auto flex items-end justify-between pt-3">
                <div>
                  <div className="inline-flex items-center border border-cream-200">
                    <button
                      onClick={() => updateQuantity(item.key, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      className="p-2.5 transition hover:bg-cream-100 disabled:opacity-40"
                      aria-label="-"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-9 text-center text-sm tabular-nums">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.key, item.quantity + 1)}
                      disabled={item.quantity >= item.maxStock}
                      className="p-2.5 transition hover:bg-cream-100 disabled:opacity-40"
                      aria-label="+"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {item.quantity >= item.maxStock && (
                    <p className="mt-1 text-[11px] text-orange-600">{t('cart.maxReached')}</p>
                  )}
                </div>
                <div className="text-end">
                  {item.oldPrice && (
                    <p className="text-xs text-ink-muted line-through">
                      {formatPrice(item.oldPrice * item.quantity, locale, config.currency)}
                    </p>
                  )}
                  <p className={item.oldPrice ? 'font-semibold text-sale' : 'font-semibold'}>
                    {formatPrice(item.unitPrice * item.quantity, locale, config.currency)}
                  </p>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-28">
        <h2 className="font-serif text-2xl font-semibold">{t('cart.title')}</h2>
        <div>
          <p className="label">{t('cart.zone')}</p>
          <ZoneSelector />
        </div>
        <FreeDeliveryHint />
        <OrderTotals />
        <Link href="/checkout" className="btn-primary w-full py-4">
          {t('cart.checkout')}
        </Link>
        <Link href="/catalogue" className="block text-center text-sm underline underline-offset-4 hover:text-gold-dark">
          {t('cart.continue')}
        </Link>
      </aside>
    </div>
  );
}
