import Script from 'next/script';
import { getSettings, getCategories } from '@/lib/data';
import { getLocale, getT } from '@/lib/i18n';
import { I18nProvider } from '@/components/layout/I18nProvider';
import { CartProvider } from '@/components/cart/CartProvider';
import { AnnouncementBar } from '@/components/layout/AnnouncementBar';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { WhatsAppButton } from '@/components/layout/WhatsAppButton';
import { IS_INDEXABLE } from '@/lib/seo';

// Google Analytics 4: only loaded on the public store, only when an ID is configured, never on non-production environments.
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const locale = getLocale();
  const t = getT(locale);
  const settings = await getSettings();
  const categories = await getCategories(locale).catch(() => []);

  return (
    <I18nProvider locale={locale}>
      {GA_ID && IS_INDEXABLE && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${GA_ID}');`}
          </Script>
        </>
      )}
      <CartProvider
        config={{
          primaryCity: settings.primaryCity,
          deliveryFeePrimary: settings.deliveryFeePrimary,
          deliveryFeeOther: settings.deliveryFeeOther,
          freeDeliveryThreshold: settings.freeDeliveryThreshold,
          currency: settings.currency,
        }}
      >
        <AnnouncementBar freeDeliveryThreshold={settings.freeDeliveryThreshold} currency={settings.currency} />
        <Header
          brandName={settings.brandName}
          brandNameAr={settings.brandNameAr}
          logoUrl={settings.logo.url}
          currency={settings.currency}
          languages={settings.languages}
          categories={categories.map((c) => ({ name: c.name, slug: c.slug }))}
        />
        <main className="min-h-[60vh]">{children}</main>
        <Footer settings={settings} t={t} locale={locale} />
        <WhatsAppButton number={settings.whatsapp} />
      </CartProvider>
    </I18nProvider>
  );
}
