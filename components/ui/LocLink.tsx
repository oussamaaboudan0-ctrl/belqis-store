'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { useOptionalI18n } from '@/components/layout/I18nProvider';
import { localizeHref } from '@/lib/locale-path';

/** next/link that keeps the visitor in the current language (Arabic URLs live under /ar). */
export default function LocLink({ href, ...props }: ComponentProps<typeof Link>) {
  const i18n = useOptionalI18n();
  const target = typeof href === 'string' && i18n ? localizeHref(i18n.locale, href) : href;
  return <Link href={target} {...props} />;
}
