import Link from '@/components/ui/LocLink';
import { Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { Logo } from './Logo';
import type { PublicSettings } from '@/types';
import type { TFunction } from '@/lib/dictionaries';
import type { Locale } from '@/lib/settings-defaults';

export function Footer({ settings, t, locale }: { settings: PublicSettings; t: TFunction; locale: Locale }) {
  return (
    <footer className="mt-24 bg-ink text-white/80">
      <div className="container-page grid gap-12 py-16 md:grid-cols-4">
        <div className="md:col-span-1">
          <Logo brandName={settings.brandName} brandNameAr={settings.brandNameAr} logoUrl={settings.logo.url} light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/60">{settings.storeInfo[locale]}</p>
          {settings.instagramUrl && (
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-10 w-10 items-center justify-center border border-white/20 transition hover:border-gold hover:text-gold"
              aria-label="Instagram"
            >
              <Instagram className="h-4 w-4" />
            </a>
          )}
        </div>

        <div>
          <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">{t('footer.shop')}</h3>
          <ul className="space-y-3 text-sm">
            <li><Link href="/catalogue" className="transition hover:text-gold">{t('nav.catalogue')}</Link></li>
            <li><Link href="/categories" className="transition hover:text-gold">{t('nav.categories')}</Link></li>
            <li><Link href="/catalogue?flag=new" className="transition hover:text-gold">{t('home.new')}</Link></li>
            <li><Link href="/catalogue?flag=promo" className="transition hover:text-gold">{t('home.promo')}</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">{t('footer.help')}</h3>
          <ul className="space-y-3 text-sm text-white/70">
            <li>{t('footer.delivery')} : 24h – 48h</li>
            <li>{t('footer.cod')}</li>
            <li>{t('footer.returns')}</li>
          </ul>
        </div>

        <div>
          <h3 className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-gold">{t('footer.contact')}</h3>
          <ul className="space-y-3 text-sm">
            {settings.phone && (
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-gold" />
                <a href={`tel:${settings.phone.replace(/\s/g, '')}`} dir="ltr" className="hover:text-gold">{settings.phone}</a>
              </li>
            )}
            {settings.email && (
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-gold" />
                <a href={`mailto:${settings.email}`} className="break-all hover:text-gold">{settings.email}</a>
              </li>
            )}
            {settings.address && (
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{settings.address}</span>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-6 text-center text-xs text-white/40">
        © {new Date().getFullYear()} {settings.brandName} — {settings.brandNameAr}. {t('footer.rights')}
      </div>
    </footer>
  );
}
