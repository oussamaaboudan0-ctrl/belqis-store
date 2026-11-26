import type { MetadataRoute } from 'next';
import { IS_INDEXABLE, SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  // Non-production environments: block everything so staging/preview can never be indexed.
  if (!IS_INDEXABLE) {
    return { rules: [{ userAgent: '*', disallow: '/' }] };
  }
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Both language versions of the private pages are blocked. `/_next/` assets stay crawlable for rendering.
        disallow: [
          '/admin/',
          '/api/',
          '/cart',
          '/checkout',
          '/order-confirmation/',
          '/ar/cart',
          '/ar/checkout',
          '/ar/order-confirmation/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
