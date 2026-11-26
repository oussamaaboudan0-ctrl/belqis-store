import Link from '@/components/ui/LocLink';
import type { Metadata } from 'next';
import { getCategories, getFilterColors, getSettings, queryProducts, ProductFlag, ProductSort } from '@/lib/data';
import { getLocale, getT } from '@/lib/i18n';
import { pageMetadata, truncate, urlFor } from '@/lib/seo';
import { breadcrumbJsonLd } from '@/lib/structured-data';
import { JsonLd } from '@/components/layout/JsonLd';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { CatalogueFilters } from '@/components/products/CatalogueFilters';
import { ProductGrid } from '@/components/products/ProductGrid';
import { cn } from '@/lib/utils';

type SearchParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const num = (v: string | undefined) => {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};
const SORTS: ProductSort[] = ['newest', 'price-asc', 'price-desc', 'popular'];
const FLAGS: ProductFlag[] = ['featured', 'new', 'promo', 'best'];
const PAGE_SIZE = 12;
/** Parameters that create near-duplicate listings: such URLs are noindex. */
const FILTER_KEYS = ['q', 'sort', 'minPrice', 'maxPrice', 'color', 'flag'];

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const locale = getLocale();
  const t = getT(locale);
  const settings = await getSettings();
  const categorySlug = one(searchParams.category);
  const page = Math.max(1, Math.floor(num(one(searchParams.page)) ?? 1));
  const category = categorySlug ? (await getCategories(locale).catch(() => [])).find((c) => c.slug === categorySlug) : undefined;
  const hasFilter = FILTER_KEYS.some((k) => one(searchParams[k]));
  // Unknown category slugs, or any filter combination, are kept out of the index.
  const noindex = hasFilter || Boolean(categorySlug && !category);

  const baseTitle = category ? t('seo.category.title', { name: category.name }) : t('seo.catalogue.title');
  const title = page > 1 ? `${baseTitle} (${page})` : baseTitle;
  const description = category
    ? truncate(category.description || t('seo.category.desc', { name: category.name }))
    : t('seo.catalogue.desc');
  const params = new URLSearchParams();
  if (category) params.set('category', category.slug);
  if (page > 1) params.set('page', String(page));

  return pageMetadata({
    locale,
    path: `/catalogue${params.toString() ? `?${params}` : ''}`,
    title,
    description,
    siteName: settings.brandName,
    absoluteTitle: Boolean(category),
    image: category?.image.url || undefined,
    noindex,
  });
}

export default async function CataloguePage({ searchParams }: { searchParams: SearchParams }) {
  const locale = getLocale();
  const t = getT(locale);
  const sortParam = one(searchParams.sort) as ProductSort | undefined;
  const flagParam = one(searchParams.flag) as ProductFlag | undefined;
  const page = Math.max(1, Math.floor(num(one(searchParams.page)) ?? 1));

  const [settings, categories, colors, result] = await Promise.all([
    getSettings(),
    getCategories(locale, true),
    getFilterColors(),
    queryProducts(
      {
        q: one(searchParams.q),
        category: one(searchParams.category),
        color: one(searchParams.color),
        minPrice: num(one(searchParams.minPrice)),
        maxPrice: num(one(searchParams.maxPrice)),
        sort: sortParam && SORTS.includes(sortParam) ? sortParam : undefined,
        flag: flagParam && FLAGS.includes(flagParam) ? flagParam : undefined,
        page,
        limit: PAGE_SIZE,
      },
      locale,
    ),
  ]);

  const activeCategory = categories.find((c) => c.slug === one(searchParams.category));
  const crumbs = [
    { name: t('seo.home.crumb'), path: '/' },
    { name: t('cat.title'), path: activeCategory ? '/catalogue' : undefined },
    ...(activeCategory ? [{ name: activeCategory.name }] : []),
  ];
  const currentPath = activeCategory ? `/catalogue?category=${activeCategory.slug}` : '/catalogue';

  const pageHref = (p: number) => {
    const next = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) {
      const value = one(v);
      if (value && k !== 'page') next.set(k, value);
    }
    if (p > 1) next.set('page', String(p));
    const qs = next.toString();
    return `/catalogue${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="container-page py-12 lg:py-16">
      <JsonLd data={breadcrumbJsonLd(locale, crumbs, urlFor(locale, currentPath))} />
      <Breadcrumbs items={crumbs} />
      <h1 className="mb-10 font-serif text-5xl font-semibold uppercase tracking-tight sm:text-6xl">
        {activeCategory ? activeCategory.name : t('cat.title')}
      </h1>
      {activeCategory?.description && <p className="-mt-6 mb-10 max-w-2xl text-ink-muted">{activeCategory.description}</p>}

      <div className="lg:grid lg:grid-cols-[15rem_1fr] lg:gap-x-12">
        <CatalogueFilters
          categories={categories.map((c) => ({ name: c.name, slug: c.slug, productCount: c.productCount }))}
          colors={colors}
        />

        <section>
          <p className="mb-6 text-sm text-ink-muted">{t('cat.products', { count: result.total })}</p>
          {result.products.length === 0 ? (
            <p className="border border-dashed border-cream-200 py-20 text-center text-ink-muted">{t('cat.empty')}</p>
          ) : (
            <ProductGrid
              products={result.products}
              locale={locale}
              t={t}
              currency={settings.currency}
              className="xl:grid-cols-3"
            />
          )}

          {result.pages > 1 && (
            <nav className="mt-14 flex items-center justify-center gap-2" aria-label="Pagination">
              {page > 1 && (
                <Link href={pageHref(page - 1)} className="btn-outline btn-sm">
                  {t('cat.prev')}
                </Link>
              )}
              {Array.from({ length: result.pages }, (_, i) => i + 1)
                .filter((p) => p === 1 || p === result.pages || Math.abs(p - page) <= 1)
                .map((p, i, arr) => (
                  <span key={p} className="flex items-center gap-2">
                    {i > 0 && arr[i - 1] !== p - 1 && <span className="text-ink-muted">…</span>}
                    <Link
                      href={pageHref(p)}
                      aria-current={p === page ? 'page' : undefined}
                      className={cn(
                        'flex h-9 w-9 items-center justify-center border text-sm transition',
                        p === page ? 'border-ink bg-ink text-white' : 'border-cream-200 hover:border-ink',
                      )}
                    >
                      {p}
                    </Link>
                  </span>
                ))}
              {page < result.pages && (
                <Link href={pageHref(page + 1)} className="btn-outline btn-sm">
                  {t('cat.next')}
                </Link>
              )}
            </nav>
          )}
        </section>
      </div>
    </div>
  );
}
