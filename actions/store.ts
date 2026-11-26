'use server';

import { revalidatePath } from 'next/cache';
import { connectDB } from '@/lib/mongodb';
import { newsletterSchema, reviewSchema } from '@/lib/validators';
import Product from '@/models/Product';
import Review from '@/models/Review';
import Subscriber from '@/models/Subscriber';
import { describeError, fail } from './helpers';
import type { ActionResult } from '@/types';

/** Error strings returned here are dictionary keys (translated by the client). */
export async function submitReview(raw: unknown): Promise<ActionResult> {
  try {
    const input = reviewSchema.parse(raw);
    await connectDB();
    const exists = await Product.exists({ _id: input.productId, isActive: true });
    if (!exists) return fail('Produit introuvable.');
    await Review.create({
      product: input.productId,
      source: 'customer',
      name: input.name,
      rating: input.rating,
      comment: input.comment,
      // Customer reviews are published only after the admin approves them.
      isApproved: false,
    });
    revalidatePath('/admin/reviews');
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}

export async function subscribeNewsletter(email: string): Promise<ActionResult> {
  try {
    const parsed = newsletterSchema.parse({ email });
    await connectDB();
    await Subscriber.create({ email: parsed.email });
    return { ok: true };
  } catch (err) {
    // Already subscribed: treat as success.
    if ((err as { code?: number })?.code === 11000) return { ok: true };
    return fail(describeError(err));
  }
}
