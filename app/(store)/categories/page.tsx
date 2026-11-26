import Link from '@/components/ui/LocLink';
import Image from 'next/image';
import type { Metadata } from 'next';
import { getCategories, getSettings } from '@/lib/data';
import { getLocale, getT } from '@/lib/i18n';
import { pageMetadata, urlFor } from '@/lib/seo';
import { breadcrumbJsonLd } from '@/lib/structured-data';
import { JsonLd } from '@/components/layout/JsonLd';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';

export async function generateMetadata(): Promise<Metadata> {
  const locale = getLocale();
  const t = getT(locale);
  const settings = await getSettings();
  return pageMetadata({
    locale,
    path: '/categories',
    title: t('seo.categories.title'),
    description: t('seo.categories.desc'),
    siteName: settings.brandName,
  });
}

export default async function CategoriesPage() {
  const locale = getLocale();
  const t = getT(locale);
  const categories = await getCategories(locale, true);
  const crumbs = [{ name: t('seo.home.crumb'), path: '/' }, { name: t('nav.categories') }];

  return (
    <div className="container-page py-12 lg:py-16">
      <JsonLd data={breadcrumbJsonLd(locale, crumbs, urlFor(locale, '/categories'))} />
      <Breadcrumbs items={crumbs} />
      <div className="mb-12 text-center">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-dark">{t('cat.collectionsSub')}</p>
        <h1 className="section-title">{t('cat.collections')}</h1>
        <div className="gold-rule" />
      </div>

      {categories.length === 0 ? (
        <p className="py-20 text-center text-ink-muted">{t('home.empty')}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/catalogue?category=${c.slug}`}
              className="group relative block aspect-[4/5] overflow-hidden bg-ink"
            >
              {c.image.url && (
                <Image
                  src={c.image.url}
                  alt={c.name}
                  fill
                  sizes="(min-width:1024px) 33vw, 50vw"
                  className="product-img object-cover opacity-90 group-hover:scale-105"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <h2 className="font-serif text-3xl font-semibold">{c.name}</h2>
                {c.description && <p className="mt-1 line-clamp-2 text-sm text-white/70">{c.description}</p>}
                <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-gold-light">
                  {t('cat.products', { count: c.productCount ?? 0 })}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
