'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Quote, X, ZoomIn } from 'lucide-react';
import { Stars } from './Stars';
import { cn } from '@/lib/utils';
import type { ReviewDTO } from '@/types';

export type ReviewItem = ReviewDTO & { date?: string };

function Lightbox({ src, onClose }: { src: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex animate-fade-in items-center justify-center bg-ink/95 p-4 sm:p-10"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <button
        className="absolute end-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/30 text-white transition hover:border-gold hover:text-gold"
        aria-label="Close"
        onClick={onClose}
      >
        <X className="h-6 w-6" />
      </button>
      <img src={src} alt="" className="max-h-full max-w-full object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
    </div>
  );
}

function useLightbox() {
  const [zoom, setZoom] = useState<string | null>(null);
  const node = zoom ? <Lightbox src={zoom} onClose={() => setZoom(null)} /> : null;
  return { setZoom, node };
}

function ReviewCard({ review, onZoom }: { review: ReviewItem; onZoom: (src: string) => void }) {
  const hasText = Boolean(review.comment);
  const showStars = !review.image || hasText;
  const showFooter = Boolean(review.name || review.date);
  const initial = review.name.trim().charAt(0).toUpperCase() || 'B';

  return (
    <article className="group flex h-full flex-col overflow-hidden border border-cream-200 bg-white text-ink transition duration-500 hover:-translate-y-1 hover:border-gold/60 hover:shadow-2xl hover:shadow-gold/15">
      {review.image && (
        <button
          type="button"
          onClick={() => onZoom(review.image!)}
          className="relative block overflow-hidden bg-cream-100"
          aria-label={review.name || 'Screenshot'}
        >
          <img
            src={review.image}
            alt={review.name}
            loading="lazy"
            className="max-h-[26rem] w-full object-cover object-top transition duration-700 group-hover:scale-[1.04]"
          />
          <span className="absolute inset-0 flex items-center justify-center bg-ink/0 transition duration-300 group-hover:bg-ink/35">
            <span className="flex h-12 w-12 scale-75 items-center justify-center rounded-full bg-white/95 opacity-0 transition duration-300 group-hover:scale-100 group-hover:opacity-100">
              <ZoomIn className="h-5 w-5" />
            </span>
          </span>
        </button>
      )}

      {(hasText || showFooter || !review.image) && (
        <div className="flex flex-1 flex-col p-6">
          {!review.image && <Quote className="mb-4 h-9 w-9 text-gold/60" strokeWidth={1.4} />}
          {showStars && <Stars value={review.rating} className="mb-3" />}
          {hasText && (
            <p className="font-serif text-[19px] italic leading-relaxed text-ink/90 rtl:not-italic">“{review.comment}”</p>
          )}
          {showFooter && (
            <footer className="mt-auto flex items-center gap-3 pt-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-lg font-semibold text-gold-light">
                {initial}
              </span>
              <span className="min-w-0">
                {review.name && <span className="block truncate text-sm font-semibold">{review.name}</span>}
                {review.date && <span className="block text-xs text-ink-muted">{review.date}</span>}
              </span>
            </footer>
          )}
        </div>
      )}
    </article>
  );
}

/** Masonry list (product pages). */
export function ReviewList({ reviews, className }: { reviews: ReviewItem[]; className?: string }) {
  const { setZoom, node } = useLightbox();
  return (
    <>
      <ul className={cn('gap-5 [&>li]:mb-5 [&>li]:break-inside-avoid', className)}>
        {reviews.map((r) => (
          <li key={r.id}>
            <ReviewCard review={r} onZoom={setZoom} />
          </li>
        ))}
      </ul>
      {node}
    </>
  );
}

/** Horizontal scroll-snap carousel (home page). Centers itself when there are only a few reviews. */
export function ReviewCarousel({ reviews }: { reviews: ReviewItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const { setZoom, node } = useLightbox();

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * el.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <div className="relative">
      <div
        ref={trackRef}
        className="flex snap-x snap-mandatory items-stretch gap-5 overflow-x-auto scroll-smooth px-1 pb-6 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>:first-child]:ms-auto [&>:last-child]:me-auto"
      >
        {reviews.map((r) => (
          <div key={r.id} className="w-[82%] shrink-0 snap-start sm:w-[340px]">
            <ReviewCard review={r} onZoom={setZoom} />
          </div>
        ))}
      </div>

      {reviews.length > 2 && (
        <div className="mt-2 flex justify-center gap-3">
          {([-1, 1] as const).map((dir) => (
            <button
              key={dir}
              onClick={() => scroll(dir)}
              aria-label={dir === 1 ? 'Next' : 'Previous'}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 text-white transition hover:border-gold hover:bg-gold hover:text-ink"
            >
              {dir === 1 ? <ChevronRight className="h-5 w-5 rtl:rotate-180" /> : <ChevronLeft className="h-5 w-5 rtl:rotate-180" />}
            </button>
          ))}
        </div>
      )}
      {node}
    </div>
  );
}
