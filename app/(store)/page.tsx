import Link from '@/components/ui/LocLink';
import Image from 'next/image';
import type { Metadata } from 'next';
import { ArrowRight, Banknote, Instagram, RotateCcw, Sparkles, Truck } from 'lucide-react';
import { getCategories, getHomeReviews, getSettings, queryProducts } from '@/lib/data';
import { getLocale, getT } from '@/lib/i18n';
import { pageMetadata } from '@/lib/seo';
import { siteJsonLd } from '@/lib/structured-data';
import { JsonLd } from '@/components/layout/JsonLd';
import { ProductGrid } from '@/components/products/ProductGrid';
import { ReviewCarousel } from '@/components/products/ReviewList';
import { Stars } from '@/components/products/Stars';
import { formatDate } from '@/lib/utils';
import { NewsletterForm } from '@/components/layout/NewsletterForm';
import type { ProductDTO } from '@/types';
import type { TFunction } from '@/lib/dictionaries';

export async function generateMetadata(): Promise<Metadata> {
  const locale = getLocale();
  const t = getT(locale);
  const settings = await getSettings();
  return pageMetadata({
    locale,
    path: '/',
    title: t('seo.home.title'),
    description: t('seo.home.desc'),
    siteName: settings.brandName,
    absoluteTitle: true,
    image: settings.heroImage.url || settings.logo.url || undefined,
  });
}

function SectionHeading({ title, sub, href, t }: { title: string; sub?: string; href?: string; t: TFunction }) {
  return (
    <div className="mb-10 flex items-end justify-between gap-4">
      <div>
        {sub && <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-dark">{sub}</p>}
        <h2 className="section-title">{title}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="group flex shrink-0 items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] hover:text-gold-dark"
        >
          {t('home.viewAll')}
          <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const locale = getLocale();
  const t = getT(locale);
  const settings = await getSettings();

  const [categories, fresh, best, featured, promo, latest, homeReviews] = await Promise.all([
    getCategories(locale, true),
    queryProducts({ flag: 'new', limit: 8 }, locale),
    queryProducts({ flag: 'best', limit: 4 }, locale),
    queryProducts({ flag: 'featured', limit: 4 }, locale),
    queryProducts({ flag: 'promo', limit: 4 }, locale),
    queryProducts({ limit: 8 }, locale),
    getHomeReviews(12).catch(() => []),
  ]);

  const newArrivals = fresh.products.length ? fresh.products : latest.products;
  const bestSellers = best.products.length ? best.products : featured.products;
  const collections = categories.filter((c) => c.image.url || (c.productCount ?? 0) > 0).slice(0, 4);
  const instagramImages = latest.products
    .flatMap((p: ProductDTO) => p.images.slice(0, 2).map((i) => ({ url: i.url, name: p.name })))
    .slice(0, 6);
  const hasProducts = latest.total > 0;
  const rated = homeReviews.filter((r) => !r.image || r.comment);
  const reviewAverage = rated.length ? rated.reduce((n, r) => n + r.rating, 0) / rated.length : 0;

  const values = [
    { icon: Truck, title: t('value.delivery.title'), text: t('value.delivery.text') },
    { icon: Banknote, title: t('value.cod.title'), text: t('value.cod.text') },
    { icon: RotateCcw, title: t('value.returns.title'), text: t('value.returns.text') },
    { icon: Sparkles, title: t('value.quality.title'), text: t('value.quality.text') },
  ];

  return (
    <>
      <JsonLd data={siteJsonLd(settings)} />
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-ink text-white">
        {settings.heroImage.url ? (
          <>
            <Image src={settings.heroImage.url} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-70" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/80 via-ink/40 to-transparent rtl:bg-gradient-to-l" />
          </>
        ) : (
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_80%_20%,rgba(184,146,74,0.35),transparent_55%),radial-gradient(ellipse_at_10%_90%,rgba(184,146,74,0.18),transparent_50%)]"
          />
        )}
        <div className="container-page flex min-h-[78vh] flex-col justify-center py-24">
          <p className="animate-fade-up mb-6 flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.4em] text-gold-light">
            <span className="h-px w-10 bg-gold" /> {t('hero.eyebrow')}
          </p>
          <h1 className="animate-fade-up max-w-3xl font-serif text-5xl font-semibold leading-[1.05] sm:text-7xl lg:text-8xl [animation-delay:120ms]">
            {t('hero.title')}
          </h1>
          <p className="animate-fade-up mt-6 max-w-lg text-base text-white/75 sm:text-lg [animation-delay:240ms]">
            {t('hero.subtitle')}
          </p>
          <div className="animate-fade-up mt-10 flex flex-wrap gap-4 [animation-delay:360ms]">
            <Link href="/catalogue" className="btn-gold px-8 py-4">
              {t('hero.cta')}
            </Link>
            <Link href="/catalogue?flag=new" className="btn border-white/40 px-8 py-4 text-white hover:bg-white hover:text-ink">
              {t('hero.cta2')}
            </Link>
          </div>
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-10 end-6 hidden select-none font-serif text-[16rem] font-bold leading-none text-gold/10 lg:block"
          >
            {locale === 'ar' ? settings.brandNameAr : 'B'}
          </span>
        </div>
      </section>

      {/* Values */}
      <section className="border-b border-cream-200 bg-white">
        <div className="container-page grid grid-cols-2 gap-6 py-8 lg:grid-cols-4">
          {values.map(({ icon: Icon, title, text }) => (
            <div key={title} className="flex items-center gap-4">
              <Icon className="h-7 w-7 shrink-0 text-gold" strokeWidth={1.3} />
              <div>
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-ink-muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {!hasProducts && (
        <section className="container-page py-24 text-center">
          <p className="font-serif text-3xl text-ink-muted">{t('home.empty')}</p>
        </section>
      )}

      {/* Featured collections */}
      {collections.length > 0 && (
        <section className="container-page pt-20">
          <SectionHeading title={t('home.collections')} sub={t('home.collectionsSub')} href="/categories" t={t} />
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {collections.map((c) => (
              <Link
                key={c.id}
                href={`/catalogue?category=${c.slug}`}
                className="group relative block aspect-[3/4] overflow-hidden bg-ink"
              >
                {c.image.url && (
                  <Image
                    src={c.image.url}
                    alt={c.name}
                    fill
                    sizes="(min-width:1024px) 25vw, 50vw"
                    className="product-img object-cover opacity-90 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                  <h3 className="font-serif text-2xl font-semibold">{c.name}</h3>
                  <span className="mt-1 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-gold-light">
                    {t('hero.cta')}
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1 rtl:rotate-180" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {newArrivals.length > 0 && (
        <section className="container-page pt-24">
          <SectionHeading title={t('home.new')} href="/catalogue?flag=new" t={t} />
          <ProductGrid products={newArrivals} locale={locale} t={t} currency={settings.currency} />
        </section>
      )}

      {bestSellers.length > 0 && (
        <section className="mt-24 bg-cream-100 py-20">
          <div className="container-page">
            <SectionHeading title={t('home.best')} href="/catalogue?sort=popular" t={t} />
            <ProductGrid products={bestSellers} locale={locale} t={t} currency={settings.currency} />
          </div>
        </section>
      )}

      {promo.products.length > 0 && (
        <section className="container-page pt-24">
          <SectionHeading title={t('home.promo')} href="/catalogue?flag=promo" t={t} />
          <ProductGrid products={promo.products} locale={locale} t={t} currency={settings.currency} />
        </section>
      )}

      {/* Customer reviews & screenshots */}
      {homeReviews.length > 0 && (
        <section className="mt-24 overflow-hidden bg-ink py-20 text-white">
          <div className="container-page">
            <div className="mb-12 text-center">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.35em] text-gold">{t('home.reviewsSub')}</p>
              <h2 className="section-title">{t('home.reviews')}</h2>
              <div className="gold-rule" />
              {reviewAverage > 0 && (
                <div className="mt-7 inline-flex items-center gap-4 border border-white/15 px-6 py-3">
                  <span className="font-serif text-4xl font-semibold text-gold-light">
                    {reviewAverage.toFixed(1).replace('.', locale === 'fr' ? ',' : '.')}
                  </span>
                  <span className="text-start">
                    <Stars value={reviewAverage} />
                    <span className="mt-1 block text-xs text-white/60">{t('reviews.count', { count: homeReviews.length })}</span>
                  </span>
                </div>
              )}
            </div>
            <ReviewCarousel
              reviews={homeReviews.map((r) => ({ ...r, date: formatDate(r.createdAt, locale) }))}
            />
          </div>
        </section>
      )}

      {/* Instagram */}
      {instagramImages.length > 0 && (
        <section className="container-page pt-24">
          <div className="mb-10 text-center">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-dark">{t('home.instagramSub')}</p>
            <h2 className="section-title">{t('home.instagram')}</h2>
            <div className="gold-rule" />
          </div>
          <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
            {instagramImages.map((img, i) => {
              const content = (
                <>
                  <Image src={img.url} alt={img.name} fill sizes="(min-width:1024px) 16vw, 33vw" className="product-img object-cover group-hover:scale-110" />
                  <span className="absolute inset-0 flex items-center justify-center bg-ink/50 opacity-0 transition group-hover:opacity-100">
                    <Instagram className="h-7 w-7 text-white" />
                  </span>
                </>
              );
              return settings.instagramUrl ? (
                <a key={`${img.url}-${i}`} href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="group relative block aspect-square overflow-hidden">
                  {content}
                </a>
              ) : (
                <div key={`${img.url}-${i}`} className="group relative aspect-square overflow-hidden">
                  {content}
                </div>
              );
            })}
          </div>
          {settings.instagramUrl && (
            <div className="mt-8 text-center">
              <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="btn-outline">
                <Instagram className="h-4 w-4" /> {t('home.followUs')}
              </a>
            </div>
          )}
        </section>
      )}

      {/* Newsletter */}
      <section className="mt-24 bg-ink py-20 text-center text-white">
        <div className="container-page">
          <h2 className="font-serif text-3xl font-semibold sm:text-4xl">{t('home.newsletter')}</h2>
          <div className="gold-rule mb-6" />
          <p className="mx-auto mb-8 max-w-md text-sm text-white/60">{t('home.newsletterSub')}</p>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
