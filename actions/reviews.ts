'use server';

import { revalidatePath } from 'next/cache';
import { isValidObjectId } from 'mongoose';
import { requireAdmin } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { deleteImages } from '@/lib/cloudinary';
import { adminReviewSchema } from '@/lib/validators';
import Review from '@/models/Review';
import Product from '@/models/Product';
import { describeError, fail } from './helpers';
import type { ActionResult } from '@/types';

function refresh() {
  revalidatePath('/', 'layout');
}

async function assertProductExists(product: string) {
  if (product && !(await Product.exists({ _id: product }))) throw new Error('PRODUCT_NOT_FOUND');
}

export async function createAdminReview(raw: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    const input = adminReviewSchema.parse(raw);
    await connectDB();
    await assertProductExists(input.product);
    await Review.create({
      product: input.product || undefined,
      source: 'admin',
      name: input.name,
      rating: input.rating,
      comment: input.comment,
      screenshot: input.screenshot,
      showOnHome: input.showOnHome,
      isApproved: input.isApproved,
    });
    refresh();
    return { ok: true };
  } catch (err) {
    if ((err as Error)?.message === 'PRODUCT_NOT_FOUND') return fail('Produit introuvable.');
    return fail(describeError(err));
  }
}

export async function updateAdminReview(id: string, raw: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isValidObjectId(id)) return fail('Avis introuvable.');
    const input = adminReviewSchema.parse(raw);
    await connectDB();
    await assertProductExists(input.product);

    const previous = await Review.findById(id).select('screenshot');
    if (!previous) return fail('Avis introuvable.');

    await Review.updateOne(
      { _id: id },
      {
        $set: {
          name: input.name,
          rating: input.rating,
          comment: input.comment,
          screenshot: input.screenshot,
          showOnHome: input.showOnHome,
          isApproved: input.isApproved,
          ...(input.product ? { product: input.product } : {}),
        },
        ...(input.product ? {} : { $unset: { product: 1 } }),
      },
      { runValidators: true },
    );

    if (previous.screenshot?.publicId && previous.screenshot.publicId !== input.screenshot.publicId) {
      await deleteImages([previous.screenshot.publicId]);
    }
    refresh();
    return { ok: true };
  } catch (err) {
    if ((err as Error)?.message === 'PRODUCT_NOT_FOUND') return fail('Produit introuvable.');
    return fail(describeError(err));
  }
}

export async function setReviewFlag(
  id: string,
  flag: 'isApproved' | 'showOnHome',
  value: boolean,
): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isValidObjectId(id)) return fail('Avis introuvable.');
    await connectDB();
    const res = await Review.updateOne({ _id: id }, { $set: { [flag]: value } });
    if (res.matchedCount === 0) return fail('Avis introuvable.');
    refresh();
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}

export async function deleteReview(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isValidObjectId(id)) return fail('Avis introuvable.');
    await connectDB();
    const review = await Review.findByIdAndDelete(id);
    if (!review) return fail('Avis introuvable.');
    await deleteImages([review.screenshot?.publicId]);
    refresh();
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}
