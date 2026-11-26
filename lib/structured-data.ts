import type { Locale } from './settings-defaults';
import type { ProductDTO, PublicSettings } from '../types';
import { SITE_URL, urlFor } from './seo';

const AVAILABLE = 'https://schema.org/InStock';
const SOLD_OUT = 'https://schema.org/OutOfStock';

export interface Crumb {
  name: string;
  /** Locale-agnostic path; omit for the current page (its URL is passed separately). */
  path?: string;
}

export function breadcrumbJsonLd(locale: Locale, crumbs: Crumb[], currentUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: c.path ? urlFor(locale, c.path) : currentUrl,
    })),
  };
}

interface ProductLdInput {
  product: ProductDTO;
  url: string;
  brand: string;
  currency: string;
  /** Real review statistics (ratings only). Omitted when there are no rated reviews. */
  rating?: { average: number; count: number };
}

/** Only real database values are emitted. Single-variant products → Product, multi-variant → ProductGroup. */
export function productJsonLd({ product, url, brand, currency, rating }: ProductLdInput) {
  const images = product.images.map((i) => i.url);
  const price = Math.round(product.effectivePrice * 100) / 100;
  const offer = (stock: number) => ({
    '@type': 'Offer',
    url,
    price,
    priceCurrency: currency,
    availability: stock > 0 ? AVAILABLE : SOLD_OUT,
    itemCondition: 'https://schema.org/NewCondition',
  });

  const common = {
    '@context': 'https://schema.org',
    name: product.name,
    description: product.description || undefined,
    image: images.length ? images : undefined,
    url,
    brand: { '@type': 'Brand', name: brand },
    ...(rating && rating.count > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Math.round(rating.average * 10) / 10,
            reviewCount: rating.count,
          },
        }
      : {}),
  };

  if (product.variants.length > 1) {
    const varies = [
      ...(product.sizes.length > 1 ? ['https://schema.org/size'] : []),
      ...(product.colors.length > 1 ? ['https://schema.org/color'] : []),
    ];
    return {
      ...common,
      '@type': 'ProductGroup',
      productGroupID: product.sku || product.slug,
      ...(varies.length ? { variesBy: varies } : {}),
      hasVariant: product.variants.map((v) => ({
        '@type': 'Product',
        name: `${product.name} – ${v.size} / ${v.color}`,
        sku: v.sku || undefined,
        size: v.size,
        color: v.color,
        image: images[0],
        offers: offer(v.stock),
      })),
    };
  }

  return { ...common, '@type': 'Product', sku: product.variants[0]?.sku || product.sku || undefined, offers: offer(product.totalStock) };
}

export function siteJsonLd(settings: PublicSettings) {
  const orgId = `${SITE_URL}/#organization`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': orgId,
        name: settings.brandName,
        alternateName: settings.brandNameAr || undefined,
        url: `${SITE_URL}/`,
        logo: settings.logo.url || undefined,
        email: settings.email || undefined,
        telephone: settings.phone || undefined,
        address: settings.address ? { '@type': 'PostalAddress', streetAddress: settings.address } : undefined,
        sameAs: settings.instagramUrl ? [settings.instagramUrl] : undefined,
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: settings.brandName,
        inLanguage: settings.languages,
        publisher: { '@id': orgId },
        potentialAction: {
          '@type': 'SearchAction',
          target: { '@type': 'EntryPoint', urlTemplate: `${SITE_URL}/catalogue?q={search_term_string}` },
          'query-input': 'required name=search_term_string',
        },
      },
    ],
  };
}
