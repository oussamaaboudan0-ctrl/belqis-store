import { ZodError } from 'zod';
import type { ActionResult } from '@/types';

export function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

export function describeError(err: unknown): string {
  if (err instanceof ZodError) return err.issues[0]?.message ?? 'Données invalides.';
  const e = err as { code?: number; keyPattern?: Record<string, unknown>; message?: string };
  if (e?.message === 'UNAUTHORIZED') return 'Session expirée. Veuillez vous reconnecter.';
  if (e?.code === 11000) {
    const key = Object.keys(e.keyPattern ?? {})[0] ?? '';
    if (key === 'slug') return 'Ce slug est déjà utilisé.';
    if (key.includes('sku')) return 'Ce SKU est déjà utilisé.';
    return 'Cette valeur existe déjà.';
  }
  console.error('[action]', err);
  return 'Une erreur est survenue. Veuillez réessayer.';
}

export type { ActionResult };
