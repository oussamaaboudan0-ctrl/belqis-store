import type { Metadata } from 'next';
import type { Locale } from './settings-defaults';

const RAW = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');

/** Canonical production origin. Falls back to localhost only for local development. */
export const SITE_URL = RAW || 'http://localhost:3000';

const IS_LOCAL = /localhost|127\.0\.0\.1|0\.0\.0\.0/.test(SITE_URL);

/**
 * Search engines may index the site only on a real production domain.
 * Local, preview and staging deployments (no NEXT_PUBLIC_SITE_URL, localhost, or VERCEL_ENV != production) stay noindex.
 */
export const IS_INDEXABLE = Boolean(RAW) && !IS_LOCAL && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production');

/** Absolute URL of a locale-agnostic path (path may contain a query string). */
export function urlFor(locale: Locale, path: string): string {
  if (locale === 'ar') return path === '/' ? `${SITE_URL}/ar` : `${SITE_URL}/ar${path}`;
  return path === '/' ? `${SITE_URL}/` : `${SITE_URL}${path}`;
}

export function languageAlternates(path: string) {
  return { fr: urlFor('fr', path), ar: urlFor('ar', path), 'x-default': urlFor('fr', path) };
}

export function truncate(text: string, max = 155): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > 80 ? cut.lastIndexOf(' ') : cut.length).trim()}…`;
}

interface PageMetaOptions {
  locale: Locale;
  /** Locale-agnostic canonical path, e.g. "/catalogue?category=robes". */
  path: string;
  title: string;
  description: string;
  siteName: string;
  /** Use the title as-is (no " | Brand" suffix). */
  absoluteTitle?: boolean;
  image?: string;
  /** noindex pages get neither canonical nor hreflang (avoids conflicting signals). */
  noindex?: boolean;
  /** Set to false when the other language version does not exist / is not translated (no hreflang then). */
  hreflang?: boolean;
  /** Extra <meta> tags, e.g. product:price:amount. */
  other?: Record<string, string>;
}

export function pageMetadata(o: PageMetaOptions): Metadata {
  const url = urlFor(o.locale, o.path);
  const ogTitle = o.absoluteTitle ? o.title : `${o.title} | ${o.siteName}`;
  const base: Metadata = {
    title: o.absoluteTitle ? { absolute: o.title } : o.title,
    description: o.description,
  };

  if (o.noindex) {
    return { ...base, robots: { index: false, follow: true } };
  }

  return {
    ...base,
    alternates: {
      canonical: url,
      ...(o.hreflang === false ? {} : { languages: languageAlternates(o.path) }),
    },
    other: o.other,
    openGraph: {
      type: 'website',
      url,
      siteName: o.siteName,
      title: ogTitle,
      description: o.description,
      locale: o.locale === 'ar' ? 'ar_MA' : 'fr_MA',
      alternateLocale: o.locale === 'ar' ? ['fr_MA'] : ['ar_MA'],
      images: o.image ? [{ url: o.image }] : undefined,
    },
    twitter: {
      card: o.image ? 'summary_large_image' : 'summary',
      title: ogTitle,
      description: o.description,
      images: o.image ? [o.image] : undefined,
    },
  };
}
