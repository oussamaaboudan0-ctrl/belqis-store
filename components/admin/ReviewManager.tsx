'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Check, EyeOff, Home, Pencil, Star, Trash2 } from 'lucide-react';
import { adminReviewSchema } from '@/lib/validators';
import { createAdminReview, deleteReview, setReviewFlag, updateAdminReview } from '@/actions/reviews';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { formatDate, cn } from '@/lib/utils';
import { ImageUploader } from './ImageUploader';

type FormValues = z.input<typeof adminReviewSchema>;

export interface AdminReview {
  id: string;
  name: string;
  rating: number;
  comment: string;
  product: string;
  productName: string;
  screenshot: { url: string; publicId: string };
  source: 'customer' | 'admin';
  showOnHome: boolean;
  isApproved: boolean;
  createdAt: string;
}

const EMPTY: FormValues = {
  name: '',
  rating: 5,
  comment: '',
  product: '',
  screenshot: { url: '', publicId: '' },
  showOnHome: false,
  isApproved: true,
};

export function ReviewManager({
  reviews,
  products,
}: {
  reviews: AdminReview[];
  products: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [pending, startTransition] = useTransition();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(adminReviewSchema), defaultValues: EMPTY });
  const rating = watch('rating') ?? 5;

  const startEdit = (r: AdminReview) => {
    setEditingId(r.id);
    setMessage(null);
    reset({
      name: r.name,
      rating: r.rating,
      comment: r.comment,
      product: r.product,
      screenshot: r.screenshot,
      showOnHome: r.showOnHome,
      isApproved: r.isApproved,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancel = () => {
    setEditingId(null);
    reset(EMPTY);
  };

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    setMessage(null);
    const res = editingId ? await updateAdminReview(editingId, values) : await createAdminReview(values);
    setSaving(false);
    if (res.ok) {
      setMessage({ type: 'ok', text: editingId ? 'Avis mis à jour.' : 'Avis ajouté.' });
      cancel();
      router.refresh();
    } else setMessage({ type: 'error', text: res.error });
  };

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setMessage(null);
      const res = await fn();
      if (!res.ok) setMessage({ type: 'error', text: res.error ?? 'Erreur.' });
      router.refresh();
    });

  const remove = (r: AdminReview) => {
    if (!window.confirm(`Supprimer définitivement cet avis${r.name ? ` de ${r.name}` : ''} ?`)) return;
    run(async () => {
      const res = await deleteReview(r.id);
      if (res.ok && editingId === r.id) cancel();
      return res;
    });
  };

  return (
    <div className="grid gap-8 xl:grid-cols-[1.1fr_1fr]">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="card h-fit space-y-5 p-6 xl:order-2">
        <h2 className="font-serif text-2xl font-semibold">{editingId ? 'Modifier l’avis' : 'Ajouter un avis'}</h2>
        <p className="text-sm text-ink-muted">
          Importez une capture d’écran (Instagram, WhatsApp…) ou saisissez un avis manuellement.
        </p>

        <Controller
          control={control}
          name="screenshot"
          render={({ field }) => (
            <ImageUploader
              label="Capture d’écran"
              folder="reviews"
              value={field.value?.url ? [field.value] : []}
              onChange={(imgs) =>
                field.onChange(imgs[0] ? { url: imgs[0].url, publicId: imgs[0].publicId ?? '' } : { url: '', publicId: '' })
              }
            />
          )}
        />

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nom de la cliente" error={errors.name?.message} hint="Optionnel avec une capture">
            <Input {...register('name')} placeholder="Sara B." />
          </Field>
          <Field label="Produit concerné" error={errors.product?.message} hint="Optionnel">
            <Select {...register('product')}>
              <option value="">— Avis général de la boutique —</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div>
          <p className="label">Note</p>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} onClick={() => setValue('rating', n)} aria-label={`${n}`}>
                <Star className={cn('h-7 w-7', n <= rating ? 'fill-gold text-gold' : 'text-cream-200')} />
              </button>
            ))}
          </div>
          {errors.rating?.message && <p className="mt-1 text-xs text-sale">{errors.rating.message}</p>}
        </div>

        <Field label="Commentaire" error={errors.comment?.message}>
          <Textarea {...register('comment')} rows={3} />
        </Field>

        <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" {...register('isApproved')} className="h-4 w-4 accent-[#B8924A]" />
            Publié sur le site
          </label>
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" {...register('showOnHome')} className="h-4 w-4 accent-[#B8924A]" />
            Afficher sur la page d’accueil
          </label>
        </div>

        {message && (
          <p role="status" className={message.type === 'ok' ? 'text-sm text-emerald-700' : 'text-sm text-sale'}>
            {message.text}
          </p>
        )}
        <div className="flex gap-3">
          <Button type="submit" variant="gold" loading={saving}>
            {editingId ? 'Enregistrer' : 'Ajouter'}
          </Button>
          {editingId && (
            <Button variant="outline" onClick={cancel}>
              Annuler
            </Button>
          )}
        </div>
      </form>

      <section className="card overflow-hidden xl:order-1">
        {reviews.length === 0 ? (
          <p className="p-6 text-sm text-ink-muted">Aucun avis pour le moment.</p>
        ) : (
          <ul className="divide-y divide-cream-200">
            {reviews.map((r) => (
              <li key={r.id} className="flex gap-4 p-4">
                <div className="h-24 w-20 shrink-0 overflow-hidden bg-cream-100">
                  {r.screenshot.url ? (
                    <a href={r.screenshot.url} target="_blank" rel="noopener noreferrer">
                      <img src={r.screenshot.url} alt="" className="h-full w-full object-cover" />
                    </a>
                  ) : (
                    <div className="flex h-full items-center justify-center text-ink-muted/40">
                      <Star className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{r.name || 'Capture d’écran'}</p>
                    <span className="inline-flex">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star key={n} className={cn('h-3.5 w-3.5', n <= r.rating ? 'fill-gold text-gold' : 'text-cream-200')} />
                      ))}
                    </span>
                  </div>
                  {r.comment && <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-ink/80">{r.comment}</p>}
                  <p className="mt-1 text-xs text-ink-muted">
                    {r.productName || 'Avis général'} · {formatDate(r.createdAt, 'fr', true)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className={r.isApproved ? 'badge bg-emerald-100 text-emerald-800' : 'badge bg-amber-100 text-amber-800'}>
                      {r.isApproved ? 'Publié' : 'En attente'}
                    </span>
                    <span className="badge bg-cream-200 text-ink-muted">{r.source === 'customer' ? 'Client' : 'Ajouté par vous'}</span>
                    {r.showOnHome && <span className="badge bg-gold/20 text-gold-dark">Accueil</span>}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    <button
                      disabled={pending}
                      onClick={() => run(() => setReviewFlag(r.id, 'isApproved', !r.isApproved))}
                      className="btn-outline btn-sm"
                      title={r.isApproved ? 'Masquer' : 'Publier'}
                    >
                      {r.isApproved ? <EyeOff className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                      {r.isApproved ? 'Masquer' : 'Publier'}
                    </button>
                    <button
                      disabled={pending}
                      onClick={() => run(() => setReviewFlag(r.id, 'showOnHome', !r.showOnHome))}
                      className={cn('btn-outline btn-sm', r.showOnHome && '!border-gold !bg-gold !text-ink')}
                      title="Afficher / retirer de l’accueil"
                    >
                      <Home className="h-3.5 w-3.5" /> Accueil
                    </button>
                    <button onClick={() => startEdit(r)} className="btn-outline btn-sm" title="Modifier" aria-label="Modifier">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      disabled={pending}
                      onClick={() => remove(r)}
                      className="btn-outline btn-sm hover:!border-sale hover:!bg-sale"
                      title="Supprimer"
                      aria-label="Supprimer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
