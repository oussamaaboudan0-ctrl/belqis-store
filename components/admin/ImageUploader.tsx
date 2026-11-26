'use client';

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Star, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface UploadedImage {
  url: string;
  publicId?: string;
  isMain?: boolean;
}

interface Props {
  value: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
  folder: 'products' | 'categories' | 'branding' | 'reviews';
  multiple?: boolean;
  max?: number;
  withMain?: boolean;
  label?: string;
}

export function ImageUploader({ value, onChange, folder, multiple = false, max = 12, withMain = false, label }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState('');

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setError('');
    const room = multiple ? max - value.length : 1;
    const list = Array.from(files).slice(0, Math.max(room, 0));
    if (list.length === 0) return setError(`Maximum ${max} images.`);

    let current = multiple ? [...value] : [];
    setUploading(list.length);
    for (const file of list) {
      const body = new FormData();
      body.append('file', file);
      body.append('folder', folder);
      try {
        const res = await fetch('/api/admin/upload', { method: 'POST', body });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error ?? 'Échec de l’envoi.');
        current = [...current, { url: data.url, publicId: data.publicId, isMain: false }];
        if (withMain && !current.some((i) => i.isMain)) current[0].isMain = true;
        onChange(current);
      } catch (err) {
        setError(`${file.name} : ${(err as Error).message}`);
      } finally {
        setUploading((n) => n - 1);
      }
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const remove = (index: number) => {
    const next = value.filter((_, i) => i !== index);
    if (withMain && next.length && !next.some((i) => i.isMain)) next[0] = { ...next[0], isMain: true };
    onChange(next);
  };

  const setMain = (index: number) => onChange(value.map((img, i) => ({ ...img, isMain: i === index })));

  const canAdd = multiple ? value.length < max : value.length === 0;

  return (
    <div>
      {label && <p className="label">{label}</p>}
      <div className="flex flex-wrap gap-3">
        {value.map((img, i) => (
          <div key={img.url} className="group relative h-32 w-24 overflow-hidden border border-cream-200 bg-cream-100">
            <img src={img.url} alt="" className="h-full w-full object-cover" />
            {withMain && img.isMain && (
              <span className="absolute inset-x-0 bottom-0 bg-gold py-0.5 text-center text-[10px] font-bold uppercase text-ink">
                Principale
              </span>
            )}
            <div className="absolute inset-x-0 top-0 flex justify-between bg-gradient-to-b from-ink/70 to-transparent p-1 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
              {withMain ? (
                <button
                  type="button"
                  onClick={() => setMain(i)}
                  title="Définir comme image principale"
                  aria-label="Définir comme image principale"
                  className="text-white"
                >
                  <Star className={cn('h-4 w-4', img.isMain && 'fill-gold text-gold')} />
                </button>
              ) : (
                <span />
              )}
              <button type="button" onClick={() => remove(i)} title="Supprimer" aria-label="Supprimer" className="text-white">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        {Array.from({ length: uploading }).map((_, i) => (
          <div key={`u${i}`} className="flex h-32 w-24 items-center justify-center border border-dashed border-cream-200 bg-cream-50">
            <Loader2 className="h-5 w-5 animate-spin text-gold" />
          </div>
        ))}
        {canAdd && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-32 w-24 flex-col items-center justify-center gap-1 border border-dashed border-ink-muted/40 text-ink-muted transition hover:border-gold hover:text-gold-dark"
          >
            <ImagePlus className="h-6 w-6" />
            <span className="text-[11px]">Ajouter</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple={multiple}
        hidden
        onChange={(e) => upload(e.target.files)}
      />
      {error && <p className="mt-2 text-xs text-sale">{error}</p>}
    </div>
  );
}
