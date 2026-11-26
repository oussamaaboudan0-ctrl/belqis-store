import Link from '@/components/ui/LocLink';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { Instagram } from 'lucide-react';
import { getProductBySlug, getReviews, getSettings, queryProducts } from '@/lib/data';
import { getLocale, getT } from '@/lib/i18n';
import { formatDate, formatPrice } from '@/lib/utils';
import { cld } from '@/lib/images';
import { pageMetadata, truncate, urlFor } from '@/lib/seo';
import { breadcrumbJsonLd, productJsonLd } from '@/lib/structured-data';
import { JsonLd } from '@/components/layout/JsonLd';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ProductGallery } from '@/components/products/ProductGallery';
import { ProductPurchase } from '@/components/products/ProductPurchase';
import { ProductAccordion } from '@/components/products/ProductAccordion';
import { PriceTag } from '@/components/products/PriceTag';
import { ProductGrid } from '@/components/products/ProductGrid';
import { ReviewForm } from '@/components/products/ReviewForm';
import { ReviewList } from '@/components/products/ReviewList';
import { Stars } from '@/components/products/Stars';

type Props = { params: { slug: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = getLocale();
  const t = getT(locale);
  const [product, settings] = await Promise.all([
    getProductBySlug(params.slug, locale).catch(() => null),
    getSettings(),
  ]);
  if (!product) return { title: t('notFound.title'), robots: { index: false, follow: false } };

  const price = formatPrice(product.effectivePrice, locale, settings.currency);
  // Only real data: the written description, or a sentence built from the product's own name, category and price.
  const description = truncate(
    product.description ||
      t('seo.product.desc', {
        name: product.name,
        category: product.category ? ` (${product.category.name})` : '',
        price,
      }),
  );

  return pageMetadata({
    locale,
    path: `/product/${product.slug}`,
    title: product.name,
    description,
    siteName: settings.brandName,
    image: cld(product.mainImage, { w: 1200, format: 'jpg' }) || undefined,
    // An Arabic page without Arabic content would duplicate the French one: keep it out of the index and out of hreflang.
    noindex: locale === 'ar' && !product.hasArabic,
    hreflang: product.hasArabic,
    other: {
      'product:price:amount': String(product.effectivePrice),
      'product:price:currency': settings.currency,
      'product:availability': product.totalStock > 0 ? 'in stock' : 'out of stock',
    },
  });
}

export default async function ProductPage({ params }: Props) {
  const locale = getLocale();
  const t = getT(locale);
  const [product, settings] = await Promise.all([getProductBySlug(params.slug, locale), getSettings()]);
  if (!product) notFound();

  const [{ reviews, average, count }, related] = await Promise.all([
    getReviews(product.id),
    queryProducts({ category: product.category?.slug, excludeId: product.id, limit: 4 }, locale),
  ]);

  const productUrl = urlFor(locale, `/product/${product.slug}`);
  const crumbs = [
    { name: t('seo.home.crumb'), path: '/' },
    { name: t('cat.title'), path: '/catalogue' },
    ...(product.category ? [{ name: product.category.name, path: `/catalogue?category=${product.category.slug}` }] : []),
    { name: product.name },
  ];

  const fmt = (n: number) => formatPrice(n, locale, settings.currency);
  const deliveryText = t('product.deliveryText', {
    primary: settings.primaryCity,
    primaryFee: fmt(settings.deliveryFeePrimary),
    otherFee: fmt(settings.deliveryFeeOther),
    threshold: fmt(settings.freeDeliveryThreshold),
  });

  const accordion = [
    ...(product.description ? [{ title: t('product.description'), content: product.description }] : []),
    { title: t('product.delivery'), content: `🚚 ${deliveryText}\n💵 ${t('product.codText')}` },
    { title: t('product.returns'), content: t('product.returnsText') },
  ];

  return (
    <div className="container-page py-10 lg:py-14">
      <JsonLd
        data={productJsonLd({
          product,
          url: productUrl,
          brand: settings.brandName,
          currency: settings.currency,
          rating: count > 0 ? { average, count } : undefined,
        })}
      />
      <JsonLd data={breadcrumbJsonLd(locale, crumbs, productUrl)} />
      <Breadcrumbs items={crumbs} />
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <ProductGallery images={product.images} name={product.name} badge={product.discount ? `-${product.discount}%` : undefined} />

        <div className="lg:pt-2">
          {product.category && (
            <Link
              href={`/catalogue?category=${product.category.slug}`}
              className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-dark hover:underline"
            >
              {product.category.name}
            </Link>
          )}
          <h1 className="mt-2 font-serif text-4xl font-semibold leading-tight sm:text-5xl">{product.name}</h1>
          {count > 0 && average > 0 && (
            <a href="#reviews" className="mt-3 flex items-center gap-2 text-sm text-ink-muted">
              <Stars value={average} /> ({count})
            </a>
          )}
          <div className="mt-4 flex items-center gap-3">
            <PriceTag price={product.price} promotionalPrice={product.promotionalPrice} locale={locale} currency={settings.currency} size="lg" />
            {product.discount > 0 && <span className="badge bg-sale text-white">-{product.discount}%</span>}
          </div>
          {product.sku && (
            <p className="mt-2 text-xs text-ink-muted">
              {t('product.sku')} : {product.sku}
            </p>
          )}

          <div className="mt-8 border border-cream-200 bg-white p-6">
            <ProductPurchase product={product} lowStockThreshold={settings.lowStockThreshold} />
          </div>

          <div className="mt-6 bg-cream-100 p-4 text-sm leading-relaxed">
            <p>🚚 {deliveryText}</p>
            <p className="mt-2">💵 {t('product.codText')}</p>
          </div>

          <div className="mt-8">
            <ProductAccordion items={accordion} />
          </div>

          {settings.instagramUrl && (
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 border-b border-ink pb-0.5 text-sm hover:text-gold-dark"
            >
              <Instagram className="h-4 w-4" /> {t('product.viewInstagram')}
            </a>
          )}
        </div>
      </div>

      <section id="reviews" className="mt-24 scroll-mt-28 border-t border-cream-200 pt-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-dark">{t('home.reviewsSub')}</p>
            <h2 className="font-serif text-3xl font-semibold uppercase sm:text-4xl">{t('product.reviews')}</h2>
          </div>
          {average > 0 && (
            <div className="flex items-center gap-4">
              <span className="font-serif text-5xl font-semibold">{average.toFixed(1).replace('.', locale === 'fr' ? ',' : '.')}</span>
              <span>
                <Stars value={average} />
                <span className="mt-1 block text-xs text-ink-muted">{t('reviews.count', { count })}</span>
              </span>
            </div>
          )}
        </div>
        {reviews.length === 0 ? (
          <p className="mb-6 text-ink-muted">{t('product.noReviews')}</p>
        ) : (
          <ReviewList
            className="mb-8 columns-1 md:columns-2 xl:columns-3"
            reviews={reviews.map((r) => ({ ...r, date: formatDate(r.createdAt, locale) }))}
          />
        )}
        <ReviewForm productId={product.id} />
      </section>

      {related.products.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-8 font-serif text-3xl font-semibold uppercase sm:text-4xl">{t('product.related')}</h2>
          <ProductGrid products={related.products} locale={locale} t={t} currency={settings.currency} />
        </section>
      )}
    </div>
  );
}
