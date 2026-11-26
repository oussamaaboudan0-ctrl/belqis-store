import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Identifiant invalide');
const MOROCCAN_PHONE = /^(?:\+212|00212|0)[5-7]\d{8}$/;

/* ----------------------------- Checkout ----------------------------- */

export const checkoutSchema = z
  .object({
    fullName: z.string().trim().min(3, 'v.name').max(80, 'v.name'),
    phone: z
      .string()
      .transform((v) => v.replace(/[\s.\-()]/g, ''))
      .refine((v) => MOROCCAN_PHONE.test(v), 'v.phone'),
    zone: z.enum(['primary', 'other']),
    city: z.string().trim().max(60).optional().default(''),
    address: z.string().trim().min(5, 'v.address').max(250, 'v.address'),
    notes: z.string().trim().max(500).optional().default(''),
    items: z
      .array(
        z.object({
          productId: objectId,
          size: z.string().trim().min(1).max(30),
          color: z.string().trim().min(1).max(40),
          quantity: z.number().int().min(1).max(20),
        }),
      )
      .min(1, 'Le panier est vide')
      .max(40),
  })
  .superRefine((val, ctx) => {
    if (val.zone === 'other' && val.city.length < 2) {
      ctx.addIssue({ code: 'custom', path: ['city'], message: 'v.city' });
    }
  });

export type CheckoutInput = z.infer<typeof checkoutSchema>;
/** Form-level type: values typed by the user before zod transforms. */
export type CheckoutFormValues = z.input<typeof checkoutSchema>;

/* ------------------------------ Reviews ----------------------------- */

export const reviewSchema = z.object({
  productId: objectId,
  name: z.string().trim().min(2, 'v.name').max(80),
  rating: z.number().int().min(1, 'v.rating').max(5, 'v.rating'),
  comment: z.string().trim().min(5, 'v.comment').max(1500),
});
export type ReviewInput = z.infer<typeof reviewSchema>;

export const newsletterSchema = z.object({ email: z.string().trim().email('v.email').max(120) });

/** Review created / edited by the admin (e.g. an Instagram or WhatsApp screenshot). */
export const adminReviewSchema = z
  .object({
    name: z.string().trim().max(80).default(''),
    rating: z
      .number({ invalid_type_error: 'Note invalide' })
      .int('Note invalide')
      .min(1, 'Note invalide')
      .max(5, 'Note invalide')
      .default(5),
    comment: z.string().trim().max(1500).default(''),
    product: z
      .string()
      .trim()
      .refine((v) => v === '' || /^[a-f\d]{24}$/i.test(v), 'Produit invalide')
      .default(''),
    screenshot: z.object({ url: z.string(), publicId: z.string() }).default({ url: '', publicId: '' }),
    showOnHome: z.boolean().default(false),
    isApproved: z.boolean().default(true),
  })
  .superRefine((v, ctx) => {
    if (!v.screenshot.url && v.comment.length < 5) {
      ctx.addIssue({
        code: 'custom',
        path: ['comment'],
        message: 'Ajoutez une capture d’écran ou un commentaire (5 caractères minimum)',
      });
    }
    if (!v.screenshot.url && v.name.length < 2) {
      ctx.addIssue({ code: 'custom', path: ['name'], message: 'Nom requis' });
    }
  });
export type AdminReviewInput = z.infer<typeof adminReviewSchema>

/* ------------------------------ Product ----------------------------- */

const optionalPrice = z.number({ invalid_type_error: 'Prix invalide' }).positive('Prix invalide').optional();

export const productSchema = z
  .object({
    name: z.string().trim().min(2, 'Nom requis').max(160),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .min(2, 'Slug requis')
      .max(100)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug invalide (lettres minuscules, chiffres et tirets)'),
    description: z.string().trim().max(5000).default(''),
    nameAr: z.string().trim().max(160).default(''),
    descriptionAr: z.string().trim().max(5000).default(''),
    price: z
      .number({ required_error: 'Prix requis', invalid_type_error: 'Prix requis' })
      .positive('Le prix doit être supérieur à 0'),
    promotionalPrice: optionalPrice,
    category: z.string().trim().optional().default(''),
    sku: z.string().trim().max(40).default(''),
    isFeatured: z.boolean().default(false),
    isNewArrival: z.boolean().default(false),
    isActive: z.boolean().default(true),
    images: z
      .array(z.object({ url: z.string().url(), publicId: z.string().default(''), isMain: z.boolean().default(false) }))
      .max(12, '12 images maximum'),
    variants: z
      .array(
        z.object({
          size: z.string().trim().min(1, 'Taille requise').max(30),
          color: z.string().trim().min(1, 'Couleur requise').max(40),
          colorHex: z
            .string()
            .regex(/^#[0-9a-fA-F]{6}$/, 'Couleur invalide')
            .default('#000000'),
          stock: z
            .number({ invalid_type_error: 'Stock invalide' })
            .int('Stock invalide')
            .min(0, 'Stock invalide'),
          sku: z.string().trim().max(60).default(''),
        }),
      )
      .min(1, 'Ajoutez au moins une variante (taille / couleur)'),
  })
  .superRefine((v, ctx) => {
    if (v.promotionalPrice != null && v.promotionalPrice >= v.price) {
      ctx.addIssue({
        code: 'custom',
        path: ['promotionalPrice'],
        message: 'Le prix promotionnel doit être inférieur au prix',
      });
    }
    const seen = new Set<string>();
    v.variants.forEach((variant, i) => {
      const key = `${variant.size.toLowerCase()}|${variant.color.toLowerCase()}`;
      if (seen.has(key)) {
        ctx.addIssue({ code: 'custom', path: ['variants', i, 'size'], message: 'Variante en double' });
      }
      seen.add(key);
    });
  });

export type ProductInput = z.infer<typeof productSchema>;

/* ----------------------------- Category ----------------------------- */

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nom requis').max(80),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, 'Slug requis')
    .max(100)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug invalide'),
  description: z.string().trim().max(1000).default(''),
  nameAr: z.string().trim().max(80).default(''),
  descriptionAr: z.string().trim().max(1000).default(''),
  image: z.object({ url: z.string(), publicId: z.string() }).default({ url: '', publicId: '' }),
  sortOrder: z.number().int().min(0).default(0),
});
export type CategoryInput = z.infer<typeof categorySchema>;

/* ------------------------------ Settings ---------------------------- */

const imageField = z.object({ url: z.string(), publicId: z.string() });

export const settingsSchema = z.object({
  brandName: z.string().trim().min(2, 'Nom requis').max(80),
  brandNameAr: z.string().trim().max(80).default(''),
  logo: imageField,
  heroImage: imageField,
  email: z.union([z.literal(''), z.string().trim().email('E-mail invalide')]),
  phone: z.string().trim().max(30).default(''),
  whatsapp: z
    .string()
    .trim()
    .regex(/^\+?\d{8,15}$/, { message: 'Numéro WhatsApp invalide (chiffres uniquement, ex : 212600000000)' })
    .or(z.literal('')),
  address: z.string().trim().max(250).default(''),
  instagramUrl: z.union([z.literal(''), z.string().trim().url('URL invalide')]),
  primaryCity: z.string().trim().min(2, 'Ville requise').max(60),
  deliveryFeePrimary: z.number({ invalid_type_error: 'Montant invalide' }).min(0, 'Montant invalide'),
  deliveryFeeOther: z.number({ invalid_type_error: 'Montant invalide' }).min(0, 'Montant invalide'),
  freeDeliveryThreshold: z.number({ invalid_type_error: 'Montant invalide' }).min(0, 'Montant invalide'),
  lowStockThreshold: z.number({ invalid_type_error: 'Valeur invalide' }).int().min(0, 'Valeur invalide'),
  languages: z.array(z.enum(['fr', 'ar'])).min(1, 'Au moins une langue'),
  storeInfoFr: z.string().trim().max(500).default(''),
  storeInfoAr: z.string().trim().max(500).default(''),
});
export type SettingsInput = z.infer<typeof settingsSchema>;

/* ------------------------------- Orders ----------------------------- */

export const orderStatusSchema = z.enum(['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED']);
export const orderNoteSchema = z.string().trim().min(1, 'Note vide').max(1000);
export const loginSchema = z.object({
  email: z.string().trim().email('E-mail invalide'),
  password: z.string().min(1, 'Mot de passe requis'),
});
export { objectId };
