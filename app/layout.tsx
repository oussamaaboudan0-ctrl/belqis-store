import type { Metadata, Viewport } from 'next';
import { Cairo, Cormorant_Garamond, Inter } from 'next/font/google';
import { getLocale } from '@/lib/i18n';
import { IS_INDEXABLE, SITE_URL } from '@/lib/seo';
import './globals.css';

const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});
// Only needed for Arabic pages, so it is not preloaded on every French page.
const arabic = Cairo({ subsets: ['arabic'], variable: '--font-arabic', display: 'swap', preload: false });

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B0B0B',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Belqis Clothes — بلقيس', template: '%s | Belqis Clothes' },
  description: 'Belqis Clothes (بلقيس) — boutique de mode : élégance, qualité et paiement à la livraison.',
  icons: { icon: '/icon.svg' },
  applicationName: 'Belqis Clothes',
  // Staging, preview and local deployments must never be indexed.
  robots: IS_INDEXABLE ? undefined : { index: false, follow: false },
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION } : undefined,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale();
  return (
    <html
      lang={locale}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
      className={`${sans.variable} ${serif.variable} ${arabic.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
