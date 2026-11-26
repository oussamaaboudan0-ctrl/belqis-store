import type { Locale } from '@/lib/settings-defaults';
import type { OrderStatus } from '@/models/Order';

export type { Locale, OrderStatus };

export interface ImageDTO {
  url: string;
  publicId: string;
  isMain: boolean;
}

export interface VariantDTO {
  size: string;
  color: string;
  colorHex: string;
  stock: number;
  sku?: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: { url: string; publicId: string };
  sortOrder: number;
  productCount?: number;
  translations?: { ar?: { name?: string; description?: string } };
}

/** Product as shown on the storefront (name/description already localized). */
export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  promotionalPrice?: number;
  effectivePrice: number;
  discount: number;
  category?: { id: string; name: string; slug: string };
  images: ImageDTO[];
  mainImage: string;
  secondImage?: string;
  variants: VariantDTO[];
  sizes: string[];
  colors: { name: string; hex: string }[];
  totalStock: number;
  isFeatured: boolean;
  isNewArrival: boolean;
  isActive: boolean;
  /** True when the product has an Arabic name (otherwise the Arabic page would just repeat French text). */
  hasArabic: boolean;
  sku?: string;
  soldCount: number;
  createdAt: string;
}

export interface ReviewDTO {
  id: string;
  name: string;
  rating: number;
  comment: string;
  image?: string;
  createdAt: string;
}

export interface OrderItemDTO {
  productId: string;
  productName: string;
  slug?: string;
  sku?: string;
  image: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  customer: { fullName: string; phone: string; city: string; address: string };
  items: OrderItemDTO[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  paymentMethod: 'COD';
  status: OrderStatus;
  notes: string;
  internalNotes: { text: string; author?: string; createdAt: string }[];
  statusHistory: { status: OrderStatus; at: string; by?: string }[];
  createdAt: string;
  updatedAt: string;
}

export interface PublicSettings {
  brandName: string;
  brandNameAr: string;
  logo: { url: string; publicId: string };
  heroImage: { url: string; publicId: string };
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  instagramUrl: string;
  primaryCity: string;
  deliveryFeePrimary: number;
  deliveryFeeOther: number;
  freeDeliveryThreshold: number;
  currency: string;
  languages: Locale[];
  lowStockThreshold: number;
  storeInfo: { fr: string; ar: string };
}

export type ActionResult<T = unknown> = ({ ok: true } & T) | { ok: false; error: string };
