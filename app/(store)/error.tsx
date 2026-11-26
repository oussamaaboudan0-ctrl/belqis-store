'use client';

import { useI18n } from '@/components/layout/I18nProvider';

export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  const { t } = useI18n();
  return (
    <div className="container-page py-28 text-center">
      <h1 className="font-serif text-4xl font-semibold">{t('error.title')}</h1>
      <p className="mt-3 text-ink-muted">{t('error.text')}</p>
      <button onClick={reset} className="btn-primary mt-8">
        {t('error.retry')}
      </button>
    </div>
  );
}
