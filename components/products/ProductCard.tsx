import Link from '@/components/ui/LocLink';
import Image from 'next/image';
import { PriceTag } from './PriceTag';
import type { ProductDTO } from '@/types';
import type { TFunction } from '@/lib/dictionaries';
import type { Locale } from '@/lib/settings-defaults';
import { cn } from '@/lib/utils';

const SIZES = '(min-width:1280px) 25vw, (min-width:768px) 33vw, 50vw';

export function ProductCard({
  product,
  locale,
  t,
  currency,
  priority,
}: {
  product: ProductDTO;
  locale: Locale;
  t: TFunction;
  currency: string;
  priority?: boolean;
}) {
  const soldOut = product.totalStock <= 0;
  return (
    <article className="group animate-fade-up">
      <Link href={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-cream-100">
          {product.mainImage ? (
            <>
              <Image
                src={product.mainImage}
                alt={product.name}
                fill
                priority={priority}
                sizes={SIZES}
                className={cn('product-img object-cover', product.secondImage && 'group-hover:opacity-0')}
              />
              {product.secondImage && (
                <Image
                  src={product.secondImage}
                  alt=""
                  fill
                  loading="lazy"
                  sizes={SIZES}
                  aria-hidden
                  className="product-img object-cover opacity-0 group-hover:opacity-100"
                />
              )}
            </>
          ) : (
            <div className="flex h-full items-center justify-center font-serif text-4xl text-gold/40">B</div>
          )}

          <div className="absolute start-2 top-2 flex flex-col items-start gap-1.5">
            {product.discount > 0 && <span className="badge bg-sale text-white">-{product.discount}%</span>}
            {product.isNewArrival && <span className="badge bg-ink text-gold-light">{t('product.new')}</span>}
          </div>
          {soldOut && (
            <div className="absolute inset-x-0 bottom-0 bg-ink/80 py-2 text-center text-[11px] uppercase tracking-widest text-white">
              {t('product.outOfStock')}
            </div>
          )}
        </div>

        <div className="mt-4 space-y-1.5">
          <h3 className="line-clamp-2 text-[15px] font-medium leading-snug transition-colors group-hover:text-gold-dark">
            {product.name}
          </h3>
          <PriceTag price={product.price} promotionalPrice={product.promotionalPrice} locale={locale} currency={currency} />
          {product.colors.length > 0 && (
            <div className="flex items-center gap-1.5 pt-1">
              {product.colors.slice(0, 6).map((c) => (
                <span
                  key={c.name}
                  title={c.name}
                  className="h-4 w-4 rounded-full border border-black/15"
                  style={{ backgroundColor: c.hex }}
                />
              ))}
              {product.colors.length > 6 && <span className="text-xs text-ink-muted">+{product.colors.length - 6}</span>}
            </div>
          )}
          {product.sizes.length > 0 && (
            <p className="text-[11px] uppercase tracking-wider text-ink-muted">{product.sizes.join(' · ')}</p>
          )}
        </div>
      </Link>
    </article>
  );
}
