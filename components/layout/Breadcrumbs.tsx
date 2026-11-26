import { ChevronRight } from 'lucide-react';
import LocLink from '@/components/ui/LocLink';

export interface BreadcrumbItem {
  name: string;
  /** Locale-agnostic path. The last item is rendered as the current page. */
  path?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.name}-${i}`} className="flex items-center gap-2">
              {i > 0 && <ChevronRight className="h-3 w-3 shrink-0 rtl:rotate-180" aria-hidden />}
              {item.path && !last ? (
                <LocLink href={item.path} className="transition hover:text-gold-dark">
                  {item.name}
                </LocLink>
              ) : (
                <span aria-current={last ? 'page' : undefined} className={last ? 'text-ink' : undefined}>
                  {item.name}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
