'use client';

import { useEffect, useRef, useState } from 'react';
import Link from '@/components/ui/LocLink';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { useI18n } from './I18nProvider';
import { formatPrice } from '@/lib/utils';
import { cld } from '@/lib/images';
import type { ProductDTO } from '@/types';

export function SearchOverlay({ open, onClose, currency }: { open: boolean; onClose: () => void; currency: string }) {
  const { t, locale, l } = useI18n();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
    else {
      setQuery('');
      setResults([]);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const id = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(q)}&limit=6&lang=${locale}`, { signal: controller.signal });
        if (res.ok) setResults((await res.json()).products ?? []);
      } catch {
        /* aborted or offline */
      } finally {
        setLoading(false);
      }
    }, 250);
    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [query, locale]);

  if (!open) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    onClose();
    router.push(l(q ? `/catalogue?q=${encodeURIComponent(q)}` : '/catalogue'));
  };

  return (
    <div className="fixed inset-0 z-[60] animate-fade-in bg-ink/60 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="container-page py-5">
          <form onSubmit={submit} className="flex items-center gap-3 border-b border-ink pb-3">
            <Search className="h-5 w-5 text-ink-muted" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('cat.searchPlaceholder')}
              className="w-full bg-transparent text-lg outline-none placeholder:text-ink-muted/50"
              aria-label={t('nav.search')}
            />
            <button type="button" onClick={onClose} aria-label={t('nav.close')}>
              <X className="h-5 w-5" />
            </button>
          </form>

          {(results.length > 0 || loading) && (
            <ul className="mt-4 grid gap-1 sm:grid-cols-2">
              {results.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/product/${p.slug}`}
                    onClick={onClose}
                    className="flex items-center gap-4 p-2 transition hover:bg-cream-100"
                  >
                    <span className="h-16 w-12 shrink-0 overflow-hidden bg-cream-100">
                      {p.mainImage && <img src={cld(p.mainImage, { w: 120 })} alt="" width={48} height={64} loading="lazy" className="h-full w-full object-cover" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="text-sm text-gold-dark">{formatPrice(p.effectivePrice, locale, currency)}</span>
                    </span>
                  </Link>
                </li>
              ))}
              {loading && results.length === 0 && <li className="p-2 text-sm text-ink-muted">…</li>}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
