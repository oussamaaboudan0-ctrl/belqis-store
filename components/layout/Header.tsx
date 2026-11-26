'use client';

import { useState } from 'react';
import Link from '@/components/ui/LocLink';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { Logo } from './Logo';
import { SearchOverlay } from './SearchOverlay';
import { useI18n } from './I18nProvider';
import { useCart } from '@/components/cart/CartProvider';
import { cn } from '@/lib/utils';
import { stripLocale } from '@/lib/locale-path';

interface HeaderProps {
  brandName: string;
  brandNameAr: string;
  logoUrl: string;
  currency: string;
  languages: string[];
  categories: { name: string; slug: string }[];
}

export function Header({ brandName, brandNameAr, logoUrl, currency, languages, categories }: HeaderProps) {
  const { t, locale } = useI18n();
  const { count, hydrated } = useCart();
  const pathname = stripLocale(usePathname());
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: '/', label: t('nav.home') },
    { href: '/catalogue', label: t('nav.catalogue') },
  ];
  const nextLocale = locale === 'fr' ? 'ar' : 'fr';
  const canSwitch = languages.includes(nextLocale);

  // Each language has its own URL. Switching is a full page load so the whole document (lang, dir, layout) is re-rendered.
  const switchLanguage = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const { pathname: current, search, hash } = window.location;
    const base = stripLocale(current);
    const target = nextLocale === 'ar' ? (base === '/' ? '/ar' : `/ar${base}`) : base;
    window.location.assign(`${target}${search}${hash}`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-cream-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-[68px] items-center justify-between gap-6">
        <div className="flex items-center gap-8">
          <button
            className="-ms-2 p-3 lg:hidden"
            onClick={() => setMenuOpen(true)}
            aria-label={t('nav.menu')}
          >
            <Menu className="h-6 w-6" />
          </button>
          <Logo brandName={brandName} brandNameAr={brandNameAr} logoUrl={logoUrl} />
          <nav className="hidden items-center gap-8 lg:flex">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  'relative py-2 text-[13px] font-medium uppercase tracking-[0.14em] transition-colors hover:text-gold-dark',
                  (l.href === '/' ? pathname === '/' : pathname.startsWith(l.href)) && 'text-gold-dark',
                )}
              >
                {l.label}
              </Link>
            ))}
            <div className="group relative">
              <Link
                href="/categories"
                className="flex items-center gap-1 py-2 text-[13px] font-medium uppercase tracking-[0.14em] transition-colors hover:text-gold-dark"
              >
                {t('nav.categories')}
                <ChevronDown className="h-3.5 w-3.5 transition group-hover:rotate-180" />
              </Link>
              {categories.length > 0 && (
                <div className="invisible absolute start-0 top-full min-w-56 translate-y-2 border border-cream-200 bg-white py-2 opacity-0 shadow-xl transition-all duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  {categories.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/catalogue?category=${c.slug}`}
                      className="block px-5 py-2.5 text-sm transition hover:bg-cream-100 hover:text-gold-dark"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-3">
          {canSwitch && (
            <a
              href={nextLocale === 'ar' ? '/ar' : '/'}
              hrefLang={nextLocale}
              lang={nextLocale}
              onClick={switchLanguage}
              className="flex min-h-11 items-center px-2.5 text-sm text-ink-muted transition hover:text-gold-dark"
              aria-label={nextLocale === 'ar' ? 'العربية' : 'Français'}
            >
              {t('nav.lang')}
            </a>
          )}
          <button onClick={() => setSearchOpen(true)} className="p-3 transition hover:text-gold-dark" aria-label={t('nav.search')}>
            <Search className="h-5 w-5" />
          </button>
          <Link href="/cart" className="relative p-3 transition hover:text-gold-dark" aria-label={t('nav.cart')}>
            <ShoppingBag className="h-5 w-5" />
            {hydrated && count > 0 && (
              <span className="absolute -end-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-ink">
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} currency={currency} />

      {menuOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setMenuOpen(false)} />
          <aside className="animate-fade-in absolute inset-y-0 start-0 w-[82%] max-w-sm overflow-y-auto bg-white p-6">
            <div className="mb-8 flex items-center justify-between">
              <Logo brandName={brandName} brandNameAr={brandNameAr} logoUrl={logoUrl} />
              <button onClick={() => setMenuOpen(false)} aria-label={t('nav.close')}>
                <X className="h-6 w-6" />
              </button>
            </div>
            <nav className="flex flex-col">
              {[...links, { href: '/categories', label: t('nav.categories') }].map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="border-b border-cream-200 py-4 text-sm font-medium uppercase tracking-[0.14em]"
                >
                  {l.label}
                </Link>
              ))}
              {categories.map((c) => (
                <Link
                  key={c.slug}
                  href={`/catalogue?category=${c.slug}`}
                  onClick={() => setMenuOpen(false)}
                  className="border-b border-cream-100 py-3 ps-4 text-sm text-ink-muted"
                >
                  {c.name}
                </Link>
              ))}
            </nav>
          </aside>
        </div>
      )}
    </header>
  );
}
