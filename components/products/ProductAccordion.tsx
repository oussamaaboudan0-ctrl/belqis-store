'use client';

import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export interface AccordionItem {
  title: string;
  content: string;
}

export function ProductAccordion({ items }: { items: AccordionItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-cream-200 border-y border-cream-200">
      {items.map((item, i) => (
        <div key={item.title}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
            className="flex w-full items-center justify-between py-4 text-start text-[13px] font-medium uppercase tracking-[0.14em]"
          >
            {item.title}
            {open === i ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </button>
          {open === i && (
            <div className="animate-fade-in whitespace-pre-line pb-5 text-sm leading-relaxed text-ink/80">{item.content}</div>
          )}
        </div>
      ))}
    </div>
  );
}
