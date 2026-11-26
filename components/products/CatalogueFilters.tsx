'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useI18n } from '@/components/layout/I18nProvider';
import Link from '@/components/ui/LocLink';
import { cn } from '@/lib/utils';

interface Props {
  categories: { name: string; slug: string; productCount?: number }[];
  colors: { name: string; hex: string }[];
}

export function CatalogueFilters({ categories, colors }: Props) {
  const { t, l } = useI18n();
  const router = useRouter();
  const params = useSearchParams();
  // The catalogue always lives at /catalogue; the language prefix comes from the locale, not from the browser path.
  const basePath = l('/catalogue');
  const [, startTransition] = useTransition();
  const [open, setOpen] = useState(false);

  const [q, setQ] = useState(params.get('q') ?? '');
  const [min, setMin] = useState(params.get('minPrice') ?? '');
  const [max, setMax] = useState(params.get('maxPrice') ?? '');

  useEffect(() => {
    setQ(params.get('q') ?? '');
    setMin(params.get('minPrice') ?? '');
    setMax(params.get('maxPrice') ?? '');
  }, [params]);

  const update = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(changes)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      next.delete('page');
      startTransition(() => router.push(`${basePath}${next.toString() ? `?${next}` : ''}`, { scroll: false }));
    },
    [params, basePath, router],
  );

  // Debounced search
  useEffect(() => {
    if (q === (params.get('q') ?? '')) return;
    const id = setTimeout(() => update({ q: q.trim() || null }), 400);
    return () => clearTimeout(id);
  }, [q, params, update]);

  const activeCategory = params.get('category');
  const activeColor = params.get('color');
  const sort = params.get('sort') ?? 'newest';
  const hasFilters = ['q', 'category', 'color', 'minPrice', 'maxPrice', 'flag'].some((k) => params.get(k));

  const sidebar = (
    <div className="space-y-9">
      <div>
        <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">{t('cat.category')}</h3>
        <ul className="space-y-2.5 text-[15px]">
          <li>
            <Link
              href="/catalogue"
              className={cn('transition hover:text-gold-dark', !activeCategory && 'border-b border-ink font-semibold')}
            >
              {t('cat.all')}
            </Link>
          </li>
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/catalogue?category=${c.slug}`}
                className={cn(
                  'transition hover:text-gold-dark',
                  activeCategory === c.slug && 'border-b border-ink font-semibold',
                )}
              >
                {c.name}
                {c.productCount != null && <sup className="ms-1 text-[10px] text-ink-muted">{c.productCount}</sup>}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">{t('cat.price')}</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update({ minPrice: min || null, maxPrice: max || null });
          }}
          className="flex items-center gap-2"
        >
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={min}
            onChange={(e) => setMin(e.target.value)}
            placeholder={t('cat.min')}
            className="input !px-3 !py-2"
            aria-label={t('cat.min')}
          />
          <span className="text-ink-muted">–</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            value={max}
            onChange={(e) => setMax(e.target.value)}
            placeholder={t('cat.max')}
            className="input !px-3 !py-2"
            aria-label={t('cat.max')}
          />
          <button type="submit" className="btn-outline btn-sm shrink-0">
            OK
          </button>
        </form>
      </div>

      {colors.length > 0 && (
        <div>
          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ink-muted">{t('cat.color')}</h3>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm">
            {colors.map((c) => (
              <li key={c.name}>
                <button
                  onClick={() => update({ color: activeColor === c.name ? null : c.name })}
                  className={cn('flex items-center gap-2 transition hover:text-gold-dark', activeColor === c.name && 'font-semibold')}
                >
                  <span
                    className={cn(
                      'h-4 w-4 rounded-full border border-black/15',
                      activeColor === c.name && 'ring-2 ring-gold ring-offset-1',
                    )}
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {hasFilters && (
        <button
          onClick={() => {
            setQ('');
            startTransition(() => router.push(basePath));
          }}
          className="flex items-center gap-1.5 text-sm text-sale underline-offset-4 hover:underline"
        >
          <X className="h-4 w-4" /> {t('cat.reset')}
        </button>
      )}
    </div>
  );

  return (
    <>
      <div className="mb-8 flex gap-3 lg:col-span-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('cat.searchPlaceholder')}
            className="input !ps-12"
            aria-label={t('nav.search')}
          />
        </div>
        <select
          value={sort}
          onChange={(e) => update({ sort: e.target.value === 'newest' ? null : e.target.value })}
          className="input w-auto min-w-40"
          aria-label={t('cat.sort')}
        >
          <option value="newest">{t('sort.newest')}</option>
          <option value="price-asc">{t('sort.priceAsc')}</option>
          <option value="price-desc">{t('sort.priceDesc')}</option>
          <option value="popular">{t('sort.popular')}</option>
        </select>
        <button className="btn-outline px-4 lg:hidden" onClick={() => setOpen(true)} aria-label={t('cat.filters')}>
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      <aside className="hidden lg:block">{sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
          <div className="animate-fade-in absolute inset-y-0 end-0 w-[85%] max-w-sm overflow-y-auto bg-white p-6">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold">{t('cat.filters')}</h2>
              <button onClick={() => setOpen(false)} aria-label={t('nav.close')}>
                <X className="h-6 w-6" />
              </button>
            </div>
            {sidebar}
          </div>
        </div>
      )}
    </>
  );
}
