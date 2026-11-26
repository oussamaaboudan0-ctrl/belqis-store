import type { Metadata } from 'next';
import { getLocale, getT } from '@/lib/i18n';
import { getSettings } from '@/lib/data';
import { pageMetadata } from '@/lib/seo';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';

export async function generateMetadata(): Promise<Metadata> {
  const locale = getLocale();
  const t = getT(locale);
  const settings = await getSettings();
  return pageMetadata({
    locale,
    path: '/checkout',
    title: t('seo.checkout.title'),
    description: t('seo.home.desc'),
    siteName: settings.brandName,
    noindex: true,
  });
}

export default function CheckoutPage() {
  const t = getT(getLocale());
  return (
    <div className="container-page py-12 lg:py-16">
      <h1 className="mb-10 font-serif text-5xl font-semibold uppercase tracking-tight">{t('checkout.confirm')}</h1>
      <CheckoutForm />
    </div>
  );
}
