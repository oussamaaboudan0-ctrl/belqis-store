import Link from '@/components/ui/LocLink';
import { getLocale, getT } from '@/lib/i18n';

export default function NotFound() {
  const t = getT(getLocale());
  return (
    <div className="container-page py-28 text-center">
      <p className="font-serif text-8xl text-gold">404</p>
      <h1 className="mt-4 font-serif text-4xl font-semibold">{t('notFound.title')}</h1>
      <p className="mt-3 text-ink-muted">{t('notFound.text')}</p>
      <Link href="/" className="btn-primary mt-8">
        {t('confirm.backHome')}
      </Link>
    </div>
  );
}
