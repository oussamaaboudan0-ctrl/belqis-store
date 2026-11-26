'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { settingsSchema } from '@/lib/validators';
import { saveSettings } from '@/actions/settings';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { ImageUploader } from './ImageUploader';

type FormValues = z.input<typeof settingsSchema>;

export function SettingsForm({ defaultValues }: { defaultValues: FormValues }) {
  const router = useRouter();
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(settingsSchema), defaultValues });

  const num = { setValueAs: (v: unknown) => (v === '' ? NaN : Number(v)) };

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    setMessage(null);
    const res = await saveSettings(values);
    setSaving(false);
    if (res.ok) {
      setMessage({ type: 'ok', text: 'Paramètres enregistrés.' });
      router.refresh();
    } else setMessage({ type: 'error', text: res.error });
  };

  const imageField = (name: 'logo' | 'heroImage', label: string) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <ImageUploader
          label={label}
          folder="branding"
          value={field.value?.url ? [field.value] : []}
          onChange={(imgs) => field.onChange(imgs[0] ? { url: imgs[0].url, publicId: imgs[0].publicId } : { url: '', publicId: '' })}
        />
      )}
    />
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      <section className="card space-y-5 p-6">
        <h2 className="font-serif text-2xl font-semibold">Marque</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Nom de la marque" error={errors.brandName?.message}>
            <Input {...register('brandName')} />
          </Field>
          <Field label="Nom en arabe" error={errors.brandNameAr?.message}>
            <Input {...register('brandNameAr')} dir="rtl" />
          </Field>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {imageField('logo', 'Logo (laisser vide pour le logo typographique)')}
          {imageField('heroImage', 'Image de la bannière d’accueil')}
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="font-serif text-2xl font-semibold">Contact & réseaux</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="E-mail" error={errors.email?.message}>
            <Input type="email" {...register('email')} />
          </Field>
          <Field label="Téléphone" error={errors.phone?.message}>
            <Input {...register('phone')} dir="ltr" />
          </Field>
          <Field label="WhatsApp" error={errors.whatsapp?.message} hint="Format international sans « + », ex : 212600000000">
            <Input {...register('whatsapp')} dir="ltr" />
          </Field>
          <Field label="URL Instagram" error={errors.instagramUrl?.message}>
            <Input {...register('instagramUrl')} dir="ltr" placeholder="https://instagram.com/…" />
          </Field>
          <Field label="Adresse" error={errors.address?.message} className="md:col-span-2">
            <Input {...register('address')} />
          </Field>
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="font-serif text-2xl font-semibold">Livraison & stock</h2>
        <div className="grid gap-5 md:grid-cols-4">
          <Field label="Ville principale" error={errors.primaryCity?.message}>
            <Input {...register('primaryCity')} />
          </Field>
          <Field label="Frais ville principale (MAD)" error={errors.deliveryFeePrimary?.message}>
            <Input type="number" min="0" step="0.01" {...register('deliveryFeePrimary', num)} />
          </Field>
          <Field label="Frais autres villes (MAD)" error={errors.deliveryFeeOther?.message}>
            <Input type="number" min="0" step="0.01" {...register('deliveryFeeOther', num)} />
          </Field>
          <Field label="Livraison gratuite dès (MAD)" error={errors.freeDeliveryThreshold?.message} hint="0 = désactivée">
            <Input type="number" min="0" step="0.01" {...register('freeDeliveryThreshold', num)} />
          </Field>
          <Field label="Seuil de stock faible" error={errors.lowStockThreshold?.message}>
            <Input type="number" min="0" step="1" {...register('lowStockThreshold', num)} />
          </Field>
          <Field label="Devise">
            <Input value="MAD" disabled readOnly />
          </Field>
        </div>
      </section>

      <section className="card space-y-5 p-6">
        <h2 className="font-serif text-2xl font-semibold">Langues & présentation</h2>
        <div className="flex flex-wrap gap-6 text-sm">
          {(
            [
              ['fr', 'Français'],
              ['ar', 'العربية (RTL)'],
            ] as const
          ).map(([code, label]) => (
            <label key={code} className="flex cursor-pointer items-center gap-2">
              <input type="checkbox" value={code} {...register('languages')} className="h-4 w-4 accent-[#B8924A]" />
              {label}
            </label>
          ))}
        </div>
        {errors.languages?.message && <p className="text-xs text-sale">{errors.languages.message}</p>}
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Présentation de la boutique (français)" error={errors.storeInfoFr?.message}>
            <Textarea {...register('storeInfoFr')} rows={3} />
          </Field>
          <Field label="Présentation de la boutique (arabe)" error={errors.storeInfoAr?.message}>
            <Textarea {...register('storeInfoAr')} rows={3} dir="rtl" />
          </Field>
        </div>
      </section>

      <div className="flex items-center gap-4">
        <Button type="submit" variant="gold" loading={saving} className="px-10">
          Enregistrer
        </Button>
        {message && (
          <p role="status" className={message.type === 'ok' ? 'text-sm text-emerald-700' : 'text-sm text-sale'}>
            {message.text}
          </p>
        )}
      </div>
    </form>
  );
}
