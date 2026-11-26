'use client';

import { createContext, useCallback, useContext, useMemo } from 'react';
import { TFunction, translate } from '@/lib/dictionaries';
import { localizeHref } from '@/lib/locale-path';
import type { Locale } from '@/lib/settings-defaults';

interface I18nContextValue {
  locale: Locale;
  t: TFunction;
  /** Prefixes a path with /ar when the current language is Arabic. */
  l: (href: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const l = useCallback((href: string) => localizeHref(locale, href), [locale]);
  const value = useMemo<I18nContextValue>(
    () => ({ locale, t: (key, vars) => translate(locale, key, vars), l }),
    [locale, l],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

export function useOptionalI18n() {
  return useContext(I18nContext);
}

export function useT() {
  return useI18n().t;
}
