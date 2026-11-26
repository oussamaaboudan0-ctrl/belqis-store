'use server';

import { revalidatePath } from 'next/cache';
import { isValidObjectId } from 'mongoose';
import { requireAdmin } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { deleteImages } from '@/lib/cloudinary';
import { categorySchema } from '@/lib/validators';
import Category from '@/models/Category';
import Product from '@/models/Product';
import { describeError, fail } from './helpers';
import type { ActionResult } from '@/types';

function toDoc(input: ReturnType<typeof categorySchema.parse>) {
  return {
    name: input.name,
    slug: input.slug,
    description: input.description,
    translations: { ar: { name: input.nameAr, description: input.descriptionAr } },
    image: input.image,
    sortOrder: input.sortOrder,
  };
}

export async function createCategory(raw: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    const input = categorySchema.parse(raw);
    await connectDB();
    await Category.create(toDoc(input));
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}

export async function updateCategory(id: string, raw: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isValidObjectId(id)) return fail('Catégorie introuvable.');
    const input = categorySchema.parse(raw);
    await connectDB();
    const previous = await Category.findByIdAndUpdate(id, { $set: toDoc(input) }, { runValidators: true });
    if (!previous) return fail('Catégorie introuvable.');
    if (previous.image?.publicId && previous.image.publicId !== input.image.publicId) {
      await deleteImages([previous.image.publicId]);
    }
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isValidObjectId(id)) return fail('Catégorie introuvable.');
    await connectDB();
    const category = await Category.findByIdAndDelete(id);
    if (!category) return fail('Catégorie introuvable.');
    await Product.updateMany({ category: id }, { $unset: { category: 1 } });
    await deleteImages([category.image?.publicId]);
    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}
