'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Star } from 'lucide-react';
import { reviewSchema } from '@/lib/validators';
import { submitReview } from '@/actions/store';
import { useT } from '@/components/layout/I18nProvider';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { z } from 'zod';

const formSchema = reviewSchema.omit({ productId: true });
type FormValues = z.infer<typeof formSchema>;

export function ReviewForm({ productId }: { productId: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState('');
  const [pending, startTransition] = useTransition();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', rating: 0, comment: '' },
  });
  const rating = watch('rating');

  const onSubmit = (values: FormValues) => {
    setServerError('');
    startTransition(async () => {
      const res = await submitReview({ ...values, productId });
      if (res.ok) setDone(true);
      else setServerError(t(res.error));
    });
  };

  if (done) return <p className="bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{t('review.thanks')}</p>;

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="btn-outline">
        {t('product.leaveReview')}
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="card animate-fade-in max-w-xl space-y-4 p-5" noValidate>
      <Field label={t('review.name')} error={errors.name && t(errors.name.message ?? 'v.required')}>
        <Input {...register('name')} autoComplete="name" />
      </Field>
      <Field label={t('review.rating')} error={errors.rating && t('v.rating')}>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} onClick={() => setValue('rating', n, { shouldValidate: true })} aria-label={`${n}`}>
              <Star className={cn('h-7 w-7', n <= rating ? 'fill-gold text-gold' : 'text-cream-200')} />
            </button>
          ))}
        </div>
      </Field>
      <Field label={t('review.comment')} error={errors.comment && t(errors.comment.message ?? 'v.required')}>
        <Textarea {...register('comment')} rows={4} />
      </Field>
      {serverError && <p className="text-sm text-sale">{serverError}</p>}
      <div className="flex gap-3">
        <Button type="submit" loading={pending}>
          {t('review.submit')}
        </Button>
        <Button variant="outline" onClick={() => setOpen(false)}>
          {t('review.cancel')}
        </Button>
      </div>
    </form>
  );
}
