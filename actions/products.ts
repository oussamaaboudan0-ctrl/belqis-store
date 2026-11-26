'use server';

import { revalidatePath } from 'next/cache';
import { isValidObjectId } from 'mongoose';
import { requireAdmin } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { deleteImages } from '@/lib/cloudinary';
import { productSchema, ProductInput } from '@/lib/validators';
import Product from '@/models/Product';
import Review from '@/models/Review';
import { describeError, fail } from './helpers';
import type { ActionResult } from '@/types';

const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');

function buildData(input: ProductInput, existingSku?: string | null) {
  const images = input.images.map((i) => ({ ...i }));
  if (images.length) {
    const main = Math.max(
      images.findIndex((i) => i.isMain),
      0,
    );
    images.forEach((img, idx) => (img.isMain = idx === main));
  }

  const sku =
    input.sku.toUpperCase() ||
    existingSku ||
    `BQ-${clean(input.slug).slice(0, 8)}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  const used = new Set<string>();
  const variants = input.variants.map((v) => {
    let vsku = v.sku.toUpperCase() || `${sku}-${clean(v.size)}-${clean(v.color).slice(0, 4)}`;
    let n = 2;
    while (used.has(vsku)) vsku = `${vsku.replace(/-\d+$/, '')}-${n++}`;
    used.add(vsku);
    return { ...v, sku: vsku };
  });

  return {
    name: input.name,
    slug: input.slug,
    description: input.description,
    translations: { ar: { name: input.nameAr, description: input.descriptionAr } },
    price: input.price,
    promotionalPrice: input.promotionalPrice,
    category: input.category && isValidObjectId(input.category) ? input.category : undefined,
    sku,
    images,
    variants,
    isFeatured: input.isFeatured,
    isNewArrival: input.isNewArrival,
    isActive: input.isActive,
  };
}

function refresh() {
  revalidatePath('/', 'layout');
}

export async function createProduct(raw: unknown): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    const input = productSchema.parse(raw);
    await connectDB();
    const product = await Product.create(buildData(input));
    refresh();
    return { ok: true, id: String(product._id) };
  } catch (err) {
    return fail(describeError(err));
  }
}

export async function updateProduct(id: string, raw: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isValidObjectId(id)) return fail('Produit introuvable.');
    const input = productSchema.parse(raw);
    await connectDB();
    const product = await Product.findById(id);
    if (!product) return fail('Produit introuvable.');

    const previousIds = product.images.map((i) => i.publicId);
    const data = buildData(input, product.sku);
    product.set(data);
    if (data.promotionalPrice == null) product.set('promotionalPrice', undefined);
    if (!data.category) product.set('category', undefined);
    await product.save();

    const keptIds = new Set(data.images.map((i) => i.publicId));
    await deleteImages(previousIds.filter((pid) => pid && !keptIds.has(pid)));
    refresh();
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isValidObjectId(id)) return fail('Produit introuvable.');
    await connectDB();
    const product = await Product.findByIdAndDelete(id);
    if (!product) return fail('Produit introuvable.');
    const productReviews = await Review.find({ product: id }).select('screenshot.publicId').lean();
    const reviewImages = productReviews.map((r) => r.screenshot?.publicId);
    await Review.deleteMany({ product: id });
    await deleteImages([...product.images.map((i) => i.publicId), ...reviewImages]);
    refresh();
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}

export async function setProductFlag(
  id: string,
  flag: 'isActive' | 'isFeatured' | 'isNewArrival',
  value: boolean,
): Promise<ActionResult> {
  try {
    await requireAdmin();
    if (!isValidObjectId(id)) return fail('Produit introuvable.');
    await connectDB();
    const res = await Product.updateOne({ _id: id }, { $set: { [flag]: value } });
    if (res.matchedCount === 0) return fail('Produit introuvable.');
    refresh();
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}
