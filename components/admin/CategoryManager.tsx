'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Pencil, Trash2 } from 'lucide-react';
import { categorySchema } from '@/lib/validators';
import { slugify } from '@/lib/utils';
import { createCategory, deleteCategory, updateCategory } from '@/actions/categories';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { ImageUploader } from './ImageUploader';

type FormValues = z.input<typeof categorySchema>;

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  nameAr: string;
  descriptionAr: string;
  image: { url: string; publicId: string };
  sortOrder: number;
  productCount: number;
}

const EMPTY: FormValues = {
  name: '',
  slug: '',
  description: '',
  nameAr: '',
  descriptionAr: '',
  image: { url: '', publicId: '' },
  sortOrder: 0,
};

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(categorySchema), defaultValues: EMPTY });

  const nameReg = register('name');

  const startEdit = (c: AdminCategory) => {
    setEditingId(c.id);
    setSlugTouched(true);
    setMessage(null);
    reset({
      name: c.name,
      slug: c.slug,
      description: c.description,
      nameAr: c.nameAr,
      descriptionAr: c.descriptionAr,
      image: c.image,
      sortOrder: c.sortOrder,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancel = () => {
    setEditingId(null);
    setSlugTouched(false);
    reset(EMPTY);
  };

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    setMessage(null);
    const res = editingId ? await updateCategory(editingId, values) : await createCategory(values);
    setSaving(false);
    if (res.ok) {
      setMessage({ type: 'ok', text: editingId ? 'Catégorie mise à jour.' : 'Catégorie créée.' });
      cancel();
      router.refresh();
    } else setMessage({ type: 'error', text: res.error });
  };

  const remove = async (c: AdminCategory) => {
    const note = c.productCount > 0 ? ` ${c.productCount} produit(s) seront conservés sans catégorie.` : '';
    if (!window.confirm(`Supprimer la catégorie « ${c.name} » ?${note}`)) return;
    const res = await deleteCategory(c.id);
    if (res.ok) {
      if (editingId === c.id) cancel();
      router.refresh();
    } else setMessage({ type: 'error', text: res.error });
  };

  return (
    <div className="grid gap-8 xl:grid-cols-[1fr_1.1fr]">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="card h-fit space-y-5 p-6 xl:order-2">
        <h2 className="font-serif text-2xl font-semibold">{editingId ? 'Modifier la catégorie' : 'Nouvelle catégorie'}</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nom (français)" error={errors.name?.message}>
            <Input
              {...nameReg}
              onChange={(e) => {
                nameReg.onChange(e);
                if (!slugTouched) setValue('slug', slugify(e.target.value));
              }}
            />
          </Field>
          <Field label="Slug" error={errors.slug?.message}>
            <Input {...register('slug', { onChange: () => setSlugTouched(true) })} dir="ltr" />
          </Field>
          <Field label="Nom (arabe)" error={errors.nameAr?.message}>
            <Input {...register('nameAr')} dir="rtl" />
          </Field>
          <Field label="Ordre d’affichage" error={errors.sortOrder?.message}>
            <Input type="number" min="0" {...register('sortOrder', { setValueAs: (v) => (v === '' ? 0 : Number(v)) })} />
          </Field>
        </div>
        <Field label="Description (français)" error={errors.description?.message}>
          <Textarea {...register('description')} rows={3} />
        </Field>
        <Field label="Description (arabe)" error={errors.descriptionAr?.message}>
          <Textarea {...register('descriptionAr')} rows={3} dir="rtl" />
        </Field>
        <Controller
          control={control}
          name="image"
          render={({ field }) => (
            <ImageUploader
              label="Image de la catégorie"
              folder="categories"
              value={field.value?.url ? [field.value] : []}
              onChange={(imgs) => field.onChange(imgs[0] ? { url: imgs[0].url, publicId: imgs[0].publicId } : { url: '', publicId: '' })}
            />
          )}
        />
        {message && (
          <p role="status" className={message.type === 'ok' ? 'text-sm text-emerald-700' : 'text-sm text-sale'}>
            {message.text}
          </p>
        )}
        <div className="flex gap-3">
          <Button type="submit" variant="gold" loading={saving}>
            {editingId ? 'Enregistrer' : 'Créer'}
          </Button>
          {editingId && (
            <Button variant="outline" onClick={cancel}>
              Annuler
            </Button>
          )}
        </div>
      </form>

      <section className="card overflow-hidden xl:order-1">
        <h2 className="p-6 pb-3 font-serif text-2xl font-semibold">Catégories ({categories.length})</h2>
        {categories.length === 0 ? (
          <p className="p-6 pt-0 text-sm text-ink-muted">Aucune catégorie. Créez la première avec le formulaire.</p>
        ) : (
          <ul className="divide-y divide-cream-200">
            {categories.map((c) => (
              <li key={c.id} className="flex items-center gap-4 px-6 py-3">
                <div className="h-16 w-12 shrink-0 overflow-hidden bg-cream-100">
                  {c.image.url && <img src={c.image.url} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {c.name} {c.nameAr && <span className="text-ink-muted">· {c.nameAr}</span>}
                  </p>
                  <p className="text-xs text-ink-muted">
                    /{c.slug} · {c.productCount} produit{c.productCount > 1 ? 's' : ''}
                  </p>
                </div>
                <button onClick={() => startEdit(c)} className="btn-outline btn-sm" aria-label="Modifier" title="Modifier">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => remove(c)}
                  className="btn-outline btn-sm hover:!border-sale hover:!bg-sale"
                  aria-label="Supprimer"
                  title="Supprimer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
