import { headers } from 'next/headers';
import { DEFAULT_LOCALE, TFunction, isLocale, translate } from './dictionaries';
import type { Locale } from './settings-defaults';

/** The language comes from the URL (/ar/… → Arabic): the middleware forwards it in a request header. */
export function getLocale(): Locale {
  const value = headers().get('x-belqis-locale');
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function getT(locale: Locale = getLocale()): TFunction {
  return (key, vars) => translate(locale, key, vars);
}

/** Picks the Arabic translation when available, otherwise falls back to the base (French) text. */
export function pick(locale: Locale, base: string | undefined, ar: string | undefined) {
  return locale === 'ar' && ar ? ar : (base ?? '');
}
