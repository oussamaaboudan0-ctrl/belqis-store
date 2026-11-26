'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { addOrderNote, updateOrderStatus } from '@/actions/orders';
import { ORDER_STATUSES, OrderStatus, STATUS_LABELS } from '@/lib/order-status';
import { Button } from '@/components/ui/Button';
import { Select, Textarea } from '@/components/ui/Field';
import { formatDate } from '@/lib/utils';

interface Props {
  orderId: string;
  status: OrderStatus;
  internalNotes: { text: string; author?: string; createdAt: string }[];
}

export function OrderActions({ orderId, status, internalNotes }: Props) {
  const router = useRouter();
  const [next, setNext] = useState<OrderStatus>(status);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const locked = status === 'CANCELLED';

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, success: string, after?: () => void) => {
    setMessage(null);
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        setMessage({ type: 'ok', text: success });
        after?.();
        router.refresh();
      } else {
        setMessage({ type: 'error', text: res.error ?? 'Erreur.' });
      }
    });
  };

  const changeStatus = (target: OrderStatus) => {
    if (target === 'CANCELLED' && !window.confirm('Annuler cette commande ? Le stock sera restitué et l’action est irréversible.')) {
      return;
    }
    run(() => updateOrderStatus(orderId, target), 'Statut mis à jour.');
  };

  return (
    <div className="space-y-8">
      <section className="card space-y-4 p-6">
        <h2 className="font-serif text-2xl font-semibold">Statut de la commande</h2>
        <div className="flex flex-wrap gap-3">
          <Select
            value={next}
            onChange={(e) => setNext(e.target.value as OrderStatus)}
            disabled={locked || pending}
            className="min-w-52 flex-1"
            aria-label="Nouveau statut"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
          <Button onClick={() => changeStatus(next)} disabled={locked || next === status} loading={pending}>
            Mettre à jour
          </Button>
          {!locked && (
            <Button variant="danger" onClick={() => changeStatus('CANCELLED')} disabled={pending}>
              Annuler la commande
            </Button>
          )}
        </div>
        {locked && <p className="text-sm text-ink-muted">Une commande annulée ne peut plus être modifiée.</p>}
        {message && (
          <p role="status" className={message.type === 'ok' ? 'text-sm text-emerald-700' : 'text-sm text-sale'}>
            {message.text}
          </p>
        )}
      </section>

      <section className="card space-y-4 p-6">
        <h2 className="font-serif text-2xl font-semibold">Notes internes</h2>
        {internalNotes.length === 0 ? (
          <p className="text-sm text-ink-muted">Aucune note.</p>
        ) : (
          <ul className="space-y-3">
            {internalNotes.map((n, i) => (
              <li key={i} className="border-s-2 border-gold bg-cream-50 px-4 py-3 text-sm">
                <p className="whitespace-pre-line">{n.text}</p>
                <p className="mt-1 text-xs text-ink-muted">
                  {n.author} · {formatDate(n.createdAt, 'fr', true)}
                </p>
              </li>
            ))}
          </ul>
        )}
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Ajouter une note interne (visible uniquement par l’équipe)…" />
        <Button
          variant="outline"
          disabled={!note.trim()}
          loading={pending}
          onClick={() => run(() => addOrderNote(orderId, note), 'Note ajoutée.', () => setNote(''))}
        >
          Ajouter la note
        </Button>
      </section>
    </div>
  );
}
