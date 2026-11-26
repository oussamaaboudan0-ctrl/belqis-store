'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from '@/components/ui/LocLink';
import { useRouter } from 'next/navigation';
import { Check, Minus, Plus } from 'lucide-react';
import { useI18n } from '@/components/layout/I18nProvider';
import { useCart } from '@/components/cart/CartProvider';
import { cn } from '@/lib/utils';
import type { ProductDTO } from '@/types';

export function ProductPurchase({ product, lowStockThreshold }: { product: ProductDTO; lowStockThreshold: number }) {
  const { t, l } = useI18n();
  const router = useRouter();
  const { addItem } = useCart();

  const firstAvailable = product.variants.find((v) => v.stock > 0) ?? product.variants[0];
  const [color, setColor] = useState(firstAvailable?.color ?? '');
  const [size, setSize] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');

  const variantsOfColor = useMemo(() => product.variants.filter((v) => v.color === color), [product.variants, color]);
  const variant = variantsOfColor.find((v) => v.size === size);
  const stock = variant?.stock ?? 0;

  // Pick a sensible default size when the colour changes.
  useEffect(() => {
    const available = variantsOfColor.filter((v) => v.stock > 0);
    if (!variantsOfColor.some((v) => v.size === size && v.stock > 0)) {
      setSize(available.length === 1 ? available[0].size : '');
    }
  }, [variantsOfColor, size]);

  useEffect(() => setQuantity((q) => Math.max(1, Math.min(q, stock || 1))), [stock]);

  const totalAvailable = product.totalStock;
  const colorInfo = product.colors.find((c) => c.name === color);

  const submit = (goCheckout: boolean) => {
    if (!variant) return setError(t('product.selectOptions'));
    if (variant.stock <= 0) return;
    setError('');
    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.mainImage,
      size: variant.size,
      color: variant.color,
      colorHex: variant.colorHex,
      unitPrice: product.effectivePrice,
      oldPrice: product.discount > 0 ? product.price : undefined,
      quantity,
      maxStock: variant.stock,
    });
    if (goCheckout) return router.push(l('/checkout'));
    setAdded(true);
    setTimeout(() => setAdded(false), 3500);
  };

  if (totalAvailable <= 0) {
    return <p className="border border-cream-200 bg-cream-100 p-4 text-center text-sm font-medium">{t('product.outOfStock')}</p>;
  }

  return (
    <div className="space-y-6">
      {product.colors.length > 0 && (
        <div>
          <p className="mb-3 text-sm text-ink-muted">
            {t('product.color')} : <span className="font-semibold text-ink">{color}</span>
          </p>
          <div className="flex flex-wrap gap-3">
            {product.colors.map((c) => {
              const soldOut = !product.variants.some((v) => v.color === c.name && v.stock > 0);
              return (
                <button
                  key={c.name}
                  onClick={() => setColor(c.name)}
                  title={c.name}
                  aria-label={c.name}
                  aria-pressed={c.name === color}
                  className={cn(
                    'relative h-9 w-9 rounded-full border border-black/15 p-0.5 transition',
                    c.name === color && 'ring-2 ring-ink ring-offset-2',
                    soldOut && 'opacity-40',
                  )}
                >
                  <span className="block h-full w-full rounded-full" style={{ backgroundColor: c.hex }} />
                  {soldOut && <span className="absolute inset-0 m-auto h-px w-full rotate-45 bg-ink/60" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <p className="mb-3 text-sm text-ink-muted">
          {t('product.size')}
          {size && <>: <span className="font-semibold text-ink">{size}</span></>}
        </p>
        <div className="flex flex-wrap gap-2">
          {variantsOfColor.map((v) => (
            <button
              key={v.size}
              disabled={v.stock <= 0}
              onClick={() => {
                setSize(v.size);
                setError('');
              }}
              aria-pressed={v.size === size}
              className={cn(
                'relative min-w-12 border px-4 py-2.5 text-sm transition',
                v.size === size ? 'border-ink bg-ink text-white' : 'border-cream-200 bg-white hover:border-ink',
                v.stock <= 0 && 'cursor-not-allowed text-ink-muted/50 line-through hover:border-cream-200',
              )}
            >
              {v.size}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <div>
          <p className="mb-2 text-sm text-ink-muted">{t('product.quantity')}</p>
          <div className="inline-flex items-center border border-cream-200 bg-white">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-3 transition hover:bg-cream-100"
              aria-label="-"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center text-sm font-medium tabular-nums">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => Math.min(Math.max(stock, 1), q + 1))}
              disabled={!variant || quantity >= stock}
              className="p-3 transition hover:bg-cream-100 disabled:opacity-40"
              aria-label="+"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
        <p
          className={cn(
            'mt-6 text-sm font-medium',
            variant && stock <= 0 ? 'text-sale' : stock > 0 && stock <= lowStockThreshold ? 'text-orange-600' : 'text-emerald-700',
          )}
        >
          {variant
            ? stock <= 0
              ? t('product.outOfStock')
              : stock <= lowStockThreshold
                ? t('product.lowStock', { count: stock })
                : t('product.inStock')
            : colorInfo
              ? t('product.inStock')
              : ''}
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-sale">
          {error}
        </p>
      )}

      <div className="space-y-3">
        <button onClick={() => submit(true)} disabled={variant ? stock <= 0 : false} className="btn-primary w-full py-4">
          {t('product.buyNow')}
        </button>
        <button onClick={() => submit(false)} disabled={variant ? stock <= 0 : false} className="btn-outline w-full py-4">
          {t('product.add')}
        </button>
        {added && (
          <p className="animate-fade-in flex items-center justify-between gap-3 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4" /> {t('product.added')}
            </span>
            <Link href="/cart" className="font-semibold underline underline-offset-4">
              {t('product.viewCart')}
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
