'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useI18n } from './I18nProvider';
import { formatPrice } from '@/lib/utils';

export function AnnouncementBar({ freeDeliveryThreshold, currency }: { freeDeliveryThreshold: number; currency: string }) {
  const { t, locale } = useI18n();
  const messages = [
    ...(freeDeliveryThreshold > 0
      ? [t('announce.1', { amount: formatPrice(freeDeliveryThreshold, locale, currency) })]
      : []),
    t('announce.2'),
    t('announce.3'),
  ];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % messages.length), 4500);
    return () => clearInterval(id);
  }, [messages.length]);

  const go = (d: number) => setIndex((i) => (i + d + messages.length) % messages.length);

  return (
    <div className="bg-ink text-white">
      <div className="container-page flex h-10 items-center justify-center gap-4 text-xs tracking-wide">
        <button onClick={() => go(-1)} aria-label="Previous" className="text-white/60 transition hover:text-gold">
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
        </button>
        <p key={index} className="animate-fade-in min-w-0 max-w-[80vw] truncate text-center">
          {messages[index % messages.length]}
        </p>
        <button onClick={() => go(1)} aria-label="Next" className="text-white/60 transition hover:text-gold">
          <ChevronRight className="h-4 w-4 rtl:rotate-180" />
        </button>
      </div>
    </div>
  );
}
