'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import { deleteProduct, setProductFlag } from '@/actions/products';

export function ProductRowActions({ id, name, isActive }: { id: string; name: string; isActive: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    startTransition(async () => {
      setError('');
      const res = await fn();
      if (!res.ok) setError(res.error ?? 'Erreur.');
      router.refresh();
    });

  return (
    <div className="flex items-center justify-end gap-1">
      <button
        disabled={pending}
        onClick={() => run(() => setProductFlag(id, 'isActive', !isActive))}
        className="btn-outline btn-sm"
        title={isActive ? 'Désactiver' : 'Activer'}
        aria-label={isActive ? 'Désactiver' : 'Activer'}
      >
        {isActive ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
      </button>
      <Link href={`/admin/products/${id}`} className="btn-outline btn-sm" title="Modifier" aria-label="Modifier">
        <Pencil className="h-3.5 w-3.5" />
      </Link>
      <button
        disabled={pending}
        onClick={() => {
          if (window.confirm(`Supprimer définitivement « ${name} » ? Les commandes existantes conservent leur historique.`)) {
            run(() => deleteProduct(id));
          }
        }}
        className="btn-outline btn-sm hover:!border-sale hover:!bg-sale"
        title="Supprimer"
        aria-label="Supprimer"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
      {error && <span className="text-xs text-sale">{error}</span>}
    </div>
  );
}
