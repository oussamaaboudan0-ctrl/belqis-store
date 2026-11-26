'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ImageDTO } from '@/types';

export function ProductGallery({ images, name, badge }: { images: ImageDTO[]; name: string; badge?: string }) {
  const [index, setIndex] = useState(0);
  if (images.length === 0) {
    return (
      <div className="flex aspect-[3/4] items-center justify-center bg-cream-100 font-serif text-6xl text-gold/40">B</div>
    );
  }
  const go = (d: number) => setIndex((i) => (i + d + images.length) % images.length);
  // First image is the product itself; the others are described by their position (no keyword stuffing).
  const altFor = (i: number) => (i === 0 ? name : `${name} – ${i + 1}/${images.length}`);

  return (
    <div>
      <div className="group relative aspect-[3/4] overflow-hidden bg-cream-100">
        <Image
          key={images[index].url}
          src={images[index].url}
          alt={altFor(index)}
          fill
          priority={index === 0}
          sizes="(min-width:1024px) 50vw, 100vw"
          className="animate-fade-in object-cover"
        />
        {badge && <span className="badge absolute start-3 top-3 bg-sale text-white">{badge}</span>}
        {images.length > 1 && (
          <>
            <button
              onClick={() => go(-1)}
              aria-label="Previous image"
              className="absolute start-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 opacity-0 shadow transition group-hover:opacity-100"
            >
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" />
            </button>
            <button
              onClick={() => go(1)}
              aria-label="Next image"
              className="absolute end-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 opacity-0 shadow transition group-hover:opacity-100"
            >
              <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.url}
              onClick={() => setIndex(i)}
              aria-label={`Image ${i + 1}`}
              className={cn(
                'relative h-24 w-[72px] shrink-0 overflow-hidden border-2 transition',
                i === index ? 'border-ink' : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <Image src={img.url} alt={altFor(i)} fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
