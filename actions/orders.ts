'use server';

import { revalidatePath } from 'next/cache';
import { isValidObjectId } from 'mongoose';
import { requireAdmin } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { orderNoteSchema, orderStatusSchema } from '@/lib/validators';
import Order from '@/models/Order';
import Product from '@/models/Product';
import Customer from '@/models/Customer';
import { describeError, fail } from './helpers';
import type { ActionResult } from '@/types';

export async function updateOrderStatus(id: string, rawStatus: string): Promise<ActionResult> {
  try {
    const session = await requireAdmin();
    if (!isValidObjectId(id)) return fail('Commande introuvable.');
    const status = orderStatusSchema.parse(rawStatus);
    await connectDB();

    // CANCELLED is terminal. The conditional update makes the transition (and the restock) happen only once.
    const previous = await Order.findOneAndUpdate(
      { _id: id, status: { $nin: ['CANCELLED', status] } },
      {
        $set: { status },
        $push: { statusHistory: { status, at: new Date(), by: session.user?.email ?? 'admin' } },
      },
      { new: false },
    );

    if (!previous) {
      const current = await Order.findById(id).select('status');
      if (!current) return fail('Commande introuvable.');
      if (current.status === 'CANCELLED') return fail('Une commande annulée ne peut plus être modifiée.');
      return { ok: true };
    }

    if (status === 'CANCELLED') {
      await Promise.all(
        previous.items.map((i) =>
          Product.updateOne(
            { _id: i.productId },
            { $inc: { 'variants.$[v].stock': i.quantity, soldCount: -i.quantity } },
            { arrayFilters: [{ 'v.size': i.size, 'v.color': i.color }] },
          ),
        ),
      );
      if (previous.customerRef) {
        await Customer.updateOne(
          { _id: previous.customerRef },
          { $inc: { ordersCount: -1, totalSpent: -previous.total } },
        );
      }
    }

    revalidatePath('/admin', 'layout');
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}

export async function addOrderNote(id: string, rawText: string): Promise<ActionResult> {
  try {
    const session = await requireAdmin();
    if (!isValidObjectId(id)) return fail('Commande introuvable.');
    const text = orderNoteSchema.parse(rawText);
    await connectDB();
    const res = await Order.updateOne(
      { _id: id },
      { $push: { internalNotes: { text, author: session.user?.email ?? 'admin', createdAt: new Date() } } },
    );
    if (res.matchedCount === 0) return fail('Commande introuvable.');
    revalidatePath(`/admin/orders/${id}`);
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}
