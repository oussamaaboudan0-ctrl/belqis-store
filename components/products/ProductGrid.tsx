import { ProductCard } from './ProductCard';
import type { ProductDTO } from '@/types';
import type { TFunction } from '@/lib/dictionaries';
import type { Locale } from '@/lib/settings-defaults';
import { cn } from '@/lib/utils';

/** `priority` is opt-in: only above-the-fold grids should preload their first images. */
export function ProductGrid({
  products,
  locale,
  t,
  currency,
  className,
  priorityCount = 0,
}: {
  products: ProductDTO[];
  locale: Locale;
  t: TFunction;
  currency: string;
  className?: string;
  priorityCount?: number;
}) {
  return (
    <div className={cn('grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4', className)}>
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} locale={locale} t={t} currency={currency} priority={i < priorityCount} />
      ))}
    </div>
  );
}
