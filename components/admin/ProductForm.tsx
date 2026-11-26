'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2 } from 'lucide-react';
import { productSchema } from '@/lib/validators';
import { slugify } from '@/lib/utils';
import { createProduct, updateProduct } from '@/actions/products';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { ImageUploader } from './ImageUploader';

type FormValues = z.input<typeof productSchema>;

interface Props {
  productId?: string;
  categories: { id: string; name: string }[];
  defaultValues?: FormValues;
}

const EMPTY: FormValues = {
  name: '',
  slug: '',
  description: '',
  nameAr: '',
  descriptionAr: '',
  price: undefined as unknown as number,
  promotionalPrice: undefined,
  category: '',
  sku: '',
  isFeatured: false,
  isNewArrival: false,
  isActive: true,
  images: [],
  variants: [{ size: '', color: '', colorHex: '#000000', stock: 0, sku: '' }],
};

const numberOrUndefined = (v: unknown) => (v === '' || v == null || Number.isNaN(Number(v)) ? undefined : Number(v));

export function ProductForm({ productId, categories, defaultValues }: Props) {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(Boolean(productId));

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: defaultValues ?? EMPTY,
  });
  const variants = useFieldArray({ control, name: 'variants' });
  const price = watch('price');
  const promo = watch('promotionalPrice');
  const discount = price && promo && promo < price ? Math.round((1 - promo / price) * 100) : 0;

  const onSubmit = async (values: FormValues) => {
    setServerError('');
    setSaving(true);
    const res = productId ? await updateProduct(productId, values) : await createProduct(values);
    setSaving(false);
    if (res.ok) {
      router.push('/admin/products');
      router.refresh();
    } else {
      setServerError(res.error);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const nameReg = register('name');
  const variantsError = errors.variants?.message ?? errors.variants?.root?.message;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      {serverError && (
        <p role="alert" className="bg-red-50 px-4 py-3 text-sm text-sale">
          {serverError}
        </p>
      )}

      <section className="card space-y-5 p-6">
        <h2 className="font-serif text-2xl font-semibold">Informations</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Nom (français)" error={errors.name?.message}>
            <Input
              {...nameReg}
              onChange={(e) => {
                nameReg.onChange(e);
                if (!slugTouched) setValue('slug', slugify(e.target.value), { shouldValidate: false });
              }}
            />
          </Field>
          <Field label="Slug (URL)" error={errors.slug?.message}>
            <Input
              {...register('slug', { onChange: () => setSlugTouched(true) })}
              dir="ltr"
              placeholder="robe-satin-noire"
            />
          </Field>
          <Field label="Nom (arabe)" error={errors.nameAr?.message} hint="Optionnel — affiché en mode arabe">
            <Input {...register('nameAr')} dir="rtl" />
          </Field>
          <Field label="SKU" error={errors.sku?.message} hint="Laissez vide pour générer automatiquement">
            <Input {...register('sku')} dir="ltr" className="uppercase" />
          </Field>
          <Field label="Description (français)" error={errors.description?.message}>
            <Textarea {...register('description')} rows={5} />
          </Field>
          <Field label="Description (arabe)" error={errors.descriptionAr?.message}>
            <Textarea {...register('descriptionAr')} rows={5} dir="rtl" />
          </Field>
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="font-serif text-2xl font-semibold">Prix & catégorie</h2>
        <div className="grid gap-5 md:grid-cols-3">
          <Field label="Prix (MAD)" error={errors.price?.message}>
            <Input type="number" step="0.01" min="0" {...register('price', { setValueAs: numberOrUndefined })} />
          </Field>
          <Field
            label="Prix promotionnel (MAD)"
            error={errors.promotionalPrice?.message}
            hint={discount ? `Remise affichée : -${discount}%` : 'Laissez vide si pas de promotion'}
          >
            <Input type="number" step="0.01" min="0" {...register('promotionalPrice', { setValueAs: numberOrUndefined })} />
          </Field>
          <Field label="Catégorie" error={errors.category?.message}>
            <Select {...register('category')}>
              <option value="">— Aucune —</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="font-serif text-2xl font-semibold">Images</h2>
        <Controller
          control={control}
          name="images"
          render={({ field }) => (
            <ImageUploader
              value={field.value}
              onChange={field.onChange}
              folder="products"
              multiple
              withMain
              label="Photos du produit (l’étoile définit l’image principale)"
            />
          )}
        />
        <p className="text-xs text-ink-muted">JPG, PNG, WebP ou AVIF — 8 Mo maximum par image.</p>
        {errors.images?.message && <p className="text-xs text-sale">{errors.images.message}</p>}
      </section>

      <section className="card space-y-5 p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold">Variantes & stock</h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => variants.append({ size: '', color: '', colorHex: '#000000', stock: 0, sku: '' })}
          >
            <Plus className="h-3.5 w-3.5" /> Ajouter une variante
          </Button>
        </div>
        {variantsError && <p className="text-xs text-sale">{variantsError}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-[11px] uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="px-1 pb-2 text-start font-medium">Taille</th>
                <th className="px-1 pb-2 text-start font-medium">Couleur</th>
                <th className="px-1 pb-2 text-start font-medium">Teinte</th>
                <th className="px-1 pb-2 text-start font-medium">Stock</th>
                <th className="px-1 pb-2 text-start font-medium">SKU (auto)</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {variants.fields.map((f, i) => {
                const e = errors.variants?.[i];
                return (
                  <tr key={f.id} className="align-top">
                    <td className="p-1">
                      <Input {...register(`variants.${i}.size`)} placeholder="M" />
                      {e?.size && <p className="mt-1 text-xs text-sale">{e.size.message}</p>}
                    </td>
                    <td className="p-1">
                      <Input {...register(`variants.${i}.color`)} placeholder="Noir" />
                      {e?.color && <p className="mt-1 text-xs text-sale">{e.color.message}</p>}
                    </td>
                    <td className="p-1">
                      <input
                        type="color"
                        {...register(`variants.${i}.colorHex`)}
                        className="h-[46px] w-14 cursor-pointer border border-cream-200 bg-white p-1"
                        aria-label="Teinte"
                      />
                    </td>
                    <td className="p-1">
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        {...register(`variants.${i}.stock`, { setValueAs: (v) => (v === '' ? NaN : Number(v)) })}
                      />
                      {e?.stock && <p className="mt-1 text-xs text-sale">{e.stock.message}</p>}
                    </td>
                    <td className="p-1">
                      <Input {...register(`variants.${i}.sku`)} dir="ltr" className="uppercase" placeholder="auto" />
                    </td>
                    <td className="p-1 text-end">
                      <button
                        type="button"
                        onClick={() => variants.remove(i)}
                        disabled={variants.fields.length === 1}
                        className="p-3 text-ink-muted transition hover:text-sale disabled:opacity-30"
                        aria-label="Supprimer la variante"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card p-6">
        <h2 className="mb-4 font-serif text-2xl font-semibold">Visibilité</h2>
        <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          {(
            [
              ['isActive', 'Actif (visible sur le site)'],
              ['isFeatured', 'Produit en vedette'],
              ['isNewArrival', 'Nouveauté'],
            ] as const
          ).map(([name, label]) => (
            <label key={name} className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" {...register(name)} className="h-4 w-4 accent-[#B8924A]" />
              {label}
            </label>
          ))}
        </div>
      </section>

      <div className="flex gap-3">
        <Button type="submit" variant="gold" loading={saving} className="px-10">
          {productId ? 'Enregistrer' : 'Créer le produit'}
        </Button>
        <Button variant="outline" onClick={() => router.push('/admin/products')}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
