import clsx, { ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { Locale } from './settings-defaults';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPrice(amount: number, locale: Locale = 'fr', currency = 'MAD') {
  const hasDecimals = Math.round(amount * 100) % 100 !== 0;
  const num = new Intl.NumberFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
  const symbol = locale === 'ar' && currency === 'MAD' ? 'د.م.' : currency;
  return `${num} ${symbol}`;
}

export function slugify(input: string) {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function discountPercent(price: number, promo?: number | null) {
  if (!promo || promo <= 0 || promo >= price) return 0;
  return Math.round((1 - promo / price) * 100);
}

export function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function formatDate(date: string | Date, locale: Locale = 'fr', withTime = false) {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-MA-u-nu-latn' : 'fr-FR', {
    dateStyle: 'medium',
    ...(withTime ? { timeStyle: 'short' } : {}),
    timeZone: 'Africa/Casablanca',
  }).format(new Date(date));
}

/** Converts Mongo documents (ObjectId, Date) into plain JSON-safe objects. */
export function serialize<T>(doc: unknown): T {
  return JSON.parse(JSON.stringify(doc)) as T;
}

export function normalizePhone(phone: string) {
  return phone.replace(/[\s.\-()]/g, '');
}
