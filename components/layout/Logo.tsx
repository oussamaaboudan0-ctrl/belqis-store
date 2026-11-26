import Link from '@/components/ui/LocLink';
import { cn } from '@/lib/utils';
import { cld } from '@/lib/images';

export function Logo({
  brandName,
  brandNameAr,
  logoUrl,
  light,
  className,
}: {
  brandName: string;
  brandNameAr?: string;
  logoUrl?: string;
  light?: boolean;
  className?: string;
}) {
  const [first, ...rest] = brandName.split(' ');
  return (
    <Link href="/" aria-label={brandName} className={cn('inline-flex items-center', className)}>
      {logoUrl ? (
        <img src={cld(logoUrl, { h: 120 })} alt={brandName} height={48} decoding="async" className="h-10 w-auto object-contain sm:h-12" />
      ) : (
        <span className="flex flex-col items-center leading-none">
          <span
            className={cn(
              'font-serif text-2xl font-bold tracking-[0.28em] sm:text-3xl',
              light ? 'text-white' : 'text-ink',
            )}
          >
            {first.toUpperCase()}
          </span>
          <span className="mt-1 flex items-center gap-2 text-[9px] tracking-[0.4em] text-gold">
            <span className="h-px w-4 bg-gold" />
            {rest.length ? rest.join(' ').toUpperCase() : brandNameAr}
            <span className="h-px w-4 bg-gold" />
          </span>
        </span>
      )}
    </Link>
  );
}
