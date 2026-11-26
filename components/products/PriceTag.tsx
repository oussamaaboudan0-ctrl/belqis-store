import { cn, formatPrice } from '@/lib/utils';
import type { Locale } from '@/lib/settings-defaults';

export function PriceTag({
  price,
  promotionalPrice,
  locale,
  currency = 'MAD',
  size = 'md',
  className,
}: {
  price: number;
  promotionalPrice?: number;
  locale: Locale;
  currency?: string;
  size?: 'md' | 'lg';
  className?: string;
}) {
  const hasPromo = promotionalPrice != null && promotionalPrice > 0 && promotionalPrice < price;
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2', size === 'lg' ? 'text-xl' : 'text-sm', className)}>
      {hasPromo ? (
        <>
          <span className="font-semibold text-sale">{formatPrice(promotionalPrice!, locale, currency)}</span>
          <span className="text-[0.85em] text-ink-muted line-through">{formatPrice(price, locale, currency)}</span>
        </>
      ) : (
        <span className="font-semibold">{formatPrice(price, locale, currency)}</span>
      )}
    </div>
  );
}
