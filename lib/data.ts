import { cache } from 'react';
import type { FilterQuery } from 'mongoose';
import { connectDB } from './mongodb';
import { DEFAULT_SETTINGS } from './settings-defaults';
import type { Locale } from './settings-defaults';
import { discountPercent, escapeRegex, serialize } from './utils';
import { pick } from './i18n';
import Product, { ProductDoc } from '../models/Product';
import Category from '../models/Category';
import Review from '../models/Review';
import StoreSettings from '../models/StoreSettings';
import type { CategoryDTO, OrderDTO, ProductDTO, PublicSettings, ReviewDTO } from '../types';
import Order from '../models/Order';

/* ------------------------------ Settings ----------------------------- */

export const getSettings = cache(async (): Promise<PublicSettings> => {
  try {
    await connectDB();
    const doc = await StoreSettings.findOne({ key: 'main' }).lean();
    if (!doc) return { ...DEFAULT_SETTINGS } as PublicSettings;
    const s = serialize<Record<string, unknown>>(doc);
    return {
      ...DEFAULT_SETTINGS,
      ...s,
      logo: { ...DEFAULT_SETTINGS.logo, ...(s.logo as object) },
      heroImage: { ...DEFAULT_SETTINGS.heroImage, ...(s.heroImage as object) },
      storeInfo: { ...DEFAULT_SETTINGS.storeInfo, ...(s.storeInfo as object) },
    } as PublicSettings;
  } catch {
    // The layout must still render when the database is temporarily unreachable.
    return { ...DEFAULT_SETTINGS } as PublicSettings;
  }
});

/* ------------------------------ Products ----------------------------- */

type LeanProduct = Omit<ProductDoc, 'category'> & {
  _id: unknown;
  createdAt: Date;
  category?: { _id: unknown; name: string; slug: string; translations?: { ar?: { name?: string } } } | null;
};

export function sumStock(variants: { stock: number }[]) {
  return variants.reduce((n, v) => n + (v.stock || 0), 0);
}

export function toProductDTO(raw: unknown, locale: Locale): ProductDTO {
  const p = serialize<LeanProduct & { _id: string }>(raw);
  const images = [...(p.images ?? [])].sort((a, b) => Number(b.isMain) - Number(a.isMain));
  const colorMap = new Map<string, string>();
  const sizes: string[] = [];
  for (const v of p.variants ?? []) {
    if (!colorMap.has(v.color)) colorMap.set(v.color, v.colorHex ?? '#000000');
    if (!sizes.includes(v.size)) sizes.push(v.size);
  }
  const cat = p.category && typeof p.category === 'object' ? p.category : undefined;
  return {
    id: String(p._id),
    name: pick(locale, p.name, p.translations?.ar?.name),
    slug: p.slug,
    description: pick(locale, p.description, p.translations?.ar?.description),
    price: p.price,
    promotionalPrice: p.promotionalPrice ?? undefined,
    effectivePrice: p.effectivePrice ?? p.price,
    discount: discountPercent(p.price, p.promotionalPrice),
    category: cat ? { id: String(cat._id), name: pick(locale, cat.name, cat.translations?.ar?.name), slug: cat.slug } : undefined,
    images: images.map((i) => ({ url: i.url, publicId: i.publicId ?? '', isMain: Boolean(i.isMain) })),
    mainImage: images[0]?.url ?? '',
    secondImage: images[1]?.url,
    variants: (p.variants ?? []).map((v) => ({
      size: v.size,
      color: v.color,
      colorHex: v.colorHex ?? '#000000',
      stock: v.stock,
      sku: v.sku ?? undefined,
    })),
    sizes,
    colors: Array.from(colorMap, ([name, hex]) => ({ name, hex })),
    totalStock: sumStock(p.variants ?? []),
    isFeatured: Boolean(p.isFeatured),
    isNewArrival: Boolean(p.isNewArrival),
    isActive: Boolean(p.isActive),
    hasArabic: Boolean(p.translations?.ar?.name),
    sku: p.sku ?? undefined,
    soldCount: p.soldCount ?? 0,
    createdAt: String(p.createdAt),
  };
}

export type ProductSort = 'newest' | 'price-asc' | 'price-desc' | 'popular';
export type ProductFlag = 'featured' | 'new' | 'promo' | 'best';

export interface ProductFilters {
  q?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  color?: string;
  sort?: ProductSort;
  flag?: ProductFlag;
  page?: number;
  limit?: number;
  excludeId?: string;
}

const SORTS: Record<ProductSort, Record<string, 1 | -1>> = {
  newest: { createdAt: -1 },
  'price-asc': { effectivePrice: 1, createdAt: -1 },
  'price-desc': { effectivePrice: -1, createdAt: -1 },
  popular: { soldCount: -1, createdAt: -1 },
};

export async function queryProducts(f: ProductFilters, locale: Locale) {
  await connectDB();
  const filter: FilterQuery<ProductDoc> = { isActive: true };

  if (f.category) {
    const cat = await Category.findOne({ slug: f.category }).select('_id').lean();
    if (!cat) return { products: [] as ProductDTO[], total: 0, pages: 0, page: 1 };
    filter.category = cat._id;
  }
  if (f.q?.trim()) {
    const rx = new RegExp(escapeRegex(f.q.trim()), 'i');
    filter.$or = [{ name: rx }, { 'translations.ar.name': rx }, { sku: rx }, { description: rx }];
  }
  if (f.minPrice != null || f.maxPrice != null) {
    filter.effectivePrice = {
      ...(f.minPrice != null ? { $gte: f.minPrice } : {}),
      ...(f.maxPrice != null ? { $lte: f.maxPrice } : {}),
    };
  }
  if (f.color) filter['variants.color'] = f.color;
  if (f.excludeId) filter._id = { $ne: f.excludeId };
  if (f.flag === 'featured') filter.isFeatured = true;
  if (f.flag === 'new') filter.isNewArrival = true;
  if (f.flag === 'promo') filter.promotionalPrice = { $gt: 0 };
  if (f.flag === 'best') filter.soldCount = { $gt: 0 };

  const limit = Math.min(Math.max(f.limit ?? 12, 1), 60);
  const page = Math.max(f.page ?? 1, 1);
  const sort = f.flag === 'best' && !f.sort ? SORTS.popular : SORTS[f.sort ?? 'newest'];

  const [docs, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug translations')
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products: docs.map((d) => toProductDTO(d, locale)),
    total,
    pages: Math.ceil(total / limit),
    page,
  };
}

export async function getProductBySlug(slug: string, locale: Locale) {
  await connectDB();
  const doc = await Product.findOne({ slug, isActive: true }).populate('category', 'name slug translations').lean();
  return doc ? toProductDTO(doc, locale) : null;
}

export async function getFilterColors(): Promise<{ name: string; hex: string }[]> {
  await connectDB();
  const rows = await Product.aggregate<{ _id: string; hex: string }>([
    { $match: { isActive: true } },
    { $unwind: '$variants' },
    { $group: { _id: '$variants.color', hex: { $first: '$variants.colorHex' } } },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((r) => ({ name: r._id, hex: r.hex }));
}

/* ----------------------------- Categories ---------------------------- */

export function toCategoryDTO(raw: unknown, locale: Locale): CategoryDTO {
  const c = serialize<Record<string, any>>(raw);
  return {
    id: String(c._id),
    name: pick(locale, c.name, c.translations?.ar?.name),
    slug: c.slug,
    description: pick(locale, c.description, c.translations?.ar?.description),
    image: c.image ?? { url: '', publicId: '' },
    sortOrder: c.sortOrder ?? 0,
    translations: c.translations,
  };
}

export async function getCategories(locale: Locale, withCounts = false): Promise<CategoryDTO[]> {
  await connectDB();
  const docs = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
  const list = docs.map((d) => toCategoryDTO(d, locale));
  if (!withCounts) return list;
  const counts = await Product.aggregate<{ _id: unknown; n: number }>([
    { $match: { isActive: true, category: { $ne: null } } },
    { $group: { _id: '$category', n: { $sum: 1 } } },
  ]);
  const map = new Map(counts.map((c) => [String(c._id), c.n]));
  return list.map((c) => ({ ...c, productCount: map.get(c.id) ?? 0 }));
}

/* ------------------------------- Reviews ----------------------------- */

function toReviewDTO(d: unknown): ReviewDTO {
  const r = serialize<Record<string, any>>(d);
  return {
    id: String(r._id),
    name: r.name ?? '',
    rating: r.rating ?? 5,
    comment: r.comment ?? '',
    image: r.screenshot?.url || undefined,
    createdAt: r.createdAt,
  };
}

export async function getReviews(productId: string) {
  await connectDB();
  const docs = await Review.find({ product: productId, isApproved: true }).sort({ createdAt: -1 }).limit(30).lean();
  const reviews = docs.map(toReviewDTO);
  // The star rating only counts reviews written by customers; testimonials added by the admin are shown but not averaged.
  const customer = docs.filter((d) => d.source !== 'admin' && d.rating);
  const average = customer.length ? customer.reduce((n, d) => n + d.rating, 0) / customer.length : 0;
  return { reviews, average, count: customer.length };
}

/** Approved reviews / screenshots the admin chose to feature on the home page. */
export async function getHomeReviews(limit = 12): Promise<ReviewDTO[]> {
  await connectDB();
  const docs = await Review.find({ isApproved: true, showOnHome: true }).sort({ createdAt: -1 }).limit(limit).lean();
  return docs.map(toReviewDTO);
}

/* -------------------------------- Orders ----------------------------- */

export function toOrderDTO(raw: unknown): OrderDTO {
  const o = serialize<Record<string, any>>(raw);
  return {
    ...o,
    id: String(o._id),
    notes: o.notes ?? '',
    internalNotes: o.internalNotes ?? [],
    statusHistory: o.statusHistory ?? [],
  } as OrderDTO;
}

export async function getOrderByNumber(orderNumber: string) {
  await connectDB();
  const doc = await Order.findOne({ orderNumber }).lean();
  return doc ? toOrderDTO(doc) : null;
}
