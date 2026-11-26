'use client';

import { useState, useTransition } from 'react';
import { subscribeNewsletter } from '@/actions/store';
import { useT } from '@/components/layout/I18nProvider';

export function NewsletterForm() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [pending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await subscribeNewsletter(email);
      if (res.ok) {
        setStatus('done');
        setEmail('');
      } else {
        setStatus('error');
        setMessage(t(res.error));
      }
    });
  };

  if (status === 'done') return <p className="text-gold-light">{t('home.subscribed')}</p>;

  return (
    <form onSubmit={submit} className="mx-auto flex max-w-lg flex-col gap-3 sm:flex-row" noValidate>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t('home.emailPlaceholder')}
        aria-label={t('home.emailPlaceholder')}
        className="w-full border border-white/20 bg-white/5 px-5 py-3.5 text-sm text-white outline-none transition placeholder:text-white/40 focus:border-gold"
      />
      <button type="submit" disabled={pending} className="btn-gold shrink-0">
        {t('home.subscribe')}
      </button>
      {status === 'error' && <p className="text-sm text-red-300 sm:basis-full">{message}</p>}
    </form>
  );
}
