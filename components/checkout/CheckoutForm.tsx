'use client';

import { useEffect, useState } from 'react';
import Link from '@/components/ui/LocLink';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Banknote } from 'lucide-react';
import { checkoutSchema, CheckoutFormValues } from '@/lib/validators';
import { useCart } from '@/components/cart/CartProvider';
import { FreeDeliveryHint, OrderTotals, ZoneSelector } from '@/components/cart/CartParts';
import { useI18n } from '@/components/layout/I18nProvider';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { formatPrice } from '@/lib/utils';
import { cld } from '@/lib/images';

export function CheckoutForm() {
  const { t, locale, l } = useI18n();
  const router = useRouter();
  const { items, hydrated, zone, config, clear } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { fullName: '', phone: '', city: '', address: '', notes: '', zone: 'primary', items: [] },
  });

  // The cart (zone + lines) lives in context; mirror it into the form so zod validates the real payload.
  useEffect(() => {
    setValue('zone', zone);
    setValue(
      'items',
      items.map((i) => ({ productId: i.productId, size: i.size, color: i.color, quantity: i.quantity })),
    );
  }, [zone, items, setValue]);

  if (!hydrated) return <div className="h-64 animate-pulse bg-cream-100" />;

  if (items.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="font-serif text-2xl">{t('cart.empty')}</p>
        <Link href="/catalogue" className="btn-primary mt-8">
          {t('cart.continue')}
        </Link>
      </div>
    );
  }

  const onSubmit = async (values: CheckoutFormValues) => {
    setServerError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.orderNumber) {
        clear();
        router.replace(l(`/order-confirmation/${data.orderNumber}`));
        return;
      }
      if (res.status === 422 && data.fields) {
        for (const [field, messages] of Object.entries<string[]>(data.fields)) {
          if (field !== 'items') setError(field as keyof CheckoutFormValues, { message: messages?.[0] });
        }
      }
      setServerError(res.status === 409 || res.status === 503 ? data.error : t('checkout.error'));
    } catch {
      setServerError(t('checkout.error'));
    } finally {
      setSubmitting(false);
    }
  };

  const err = (name: keyof CheckoutFormValues) => {
    const message = errors[name]?.message;
    return typeof message === 'string' ? t(message) : undefined;
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-10 lg:grid-cols-[1fr_26rem]">
      <div className="space-y-5">
        <h2 className="flex items-center gap-3 text-sm font-bold uppercase tracking-[0.16em]">
          <Banknote className="h-5 w-5 text-gold" />
          {t('checkout.title')}
        </h2>
        <Field error={err('fullName')}>
          <Input {...register('fullName')} placeholder={t('checkout.fullName')} autoComplete="name" />
        </Field>
        <Field error={err('phone')}>
          <Input {...register('phone')} type="tel" dir="ltr" placeholder={t('checkout.phone')} autoComplete="tel" inputMode="tel" />
        </Field>
        <ZoneSelector />
        {zone === 'other' && (
          <Field error={err('city')}>
            <Input {...register('city')} placeholder={t('checkout.city')} autoComplete="address-level2" />
          </Field>
        )}
        <FreeDeliveryHint />
        <Field error={err('address')}>
          <Input {...register('address')} placeholder={t('checkout.address')} autoComplete="street-address" />
        </Field>
        <Field error={err('notes')}>
          <Textarea {...register('notes')} rows={3} placeholder={t('checkout.notes')} />
        </Field>
        <p className="bg-cream-100 px-4 py-3 text-sm">💵 {t('checkout.codNote')}</p>
      </div>

      <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-28">
        <h2 className="font-serif text-2xl font-semibold">{t('checkout.summary')}</h2>
        <ul className="max-h-72 divide-y divide-cream-200 overflow-y-auto">
          {items.map((i) => (
            <li key={i.key} className="flex gap-3 py-3">
              <div className="relative h-16 w-12 shrink-0 overflow-hidden bg-cream-100">
                {i.image && <img src={cld(i.image, { w: 120 })} alt="" width={48} height={64} loading="lazy" className="h-full w-full object-cover" />}
                <span className="absolute -end-0 -top-0 bg-ink px-1.5 text-[10px] font-bold text-white">{i.quantity}</span>
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="line-clamp-1 font-medium">{i.name}</p>
                <p className="text-xs text-ink-muted">
                  {i.color} · {i.size}
                </p>
              </div>
              <p className="text-sm font-medium">{formatPrice(i.unitPrice * i.quantity, locale, config.currency)}</p>
            </li>
          ))}
        </ul>
        <OrderTotals />
        {serverError && (
          <p role="alert" className="bg-red-50 px-4 py-3 text-sm text-sale">
            {serverError}
          </p>
        )}
        <Button type="submit" loading={submitting} className="w-full py-4">
          {submitting ? t('checkout.processing') : t('checkout.confirm')}
        </Button>
      </aside>
    </form>
  );
}
