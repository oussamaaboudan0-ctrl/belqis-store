import type { Locale } from './settings-defaults';

/** Arabic lives under /ar/…; French (default) has no prefix. */
export function localizeHref(locale: Locale, href: string): string {
  if (locale !== 'ar') return href;
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  if (href === '/ar' || href.startsWith('/ar/') || href.startsWith('/ar?')) return href;
  if (href.startsWith('/admin') || href.startsWith('/api')) return href;
  if (href === '/') return '/ar';
  if (href.startsWith('/?')) return `/ar${href.slice(1)}`;
  return `/ar${href}`;
}

export function stripLocale(pathname: string): string {
  if (pathname === '/ar') return '/';
  if (pathname.startsWith('/ar/')) return pathname.slice(3);
  return pathname;
}
