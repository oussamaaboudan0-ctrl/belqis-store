import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';

const ImageSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    isMain: { type: Boolean, default: false },
  },
  { _id: false },
);

const VariantSchema = new Schema(
  {
    size: { type: String, required: true, trim: true },
    color: { type: String, required: true, trim: true },
    colorHex: { type: String, default: '#000000' },
    stock: { type: Number, required: true, min: 0, default: 0, validate: Number.isInteger },
    sku: { type: String, trim: true, uppercase: true },
  },
  { _id: false },
);

const ProductSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, default: '', maxlength: 5000 },
    translations: {
      ar: {
        name: { type: String, trim: true, default: '' },
        description: { type: String, trim: true, default: '' },
      },
    },
    price: { type: Number, required: true, min: 0 },
    promotionalPrice: {
      type: Number,
      min: 0,
      validate: {
        validator(this: { price?: number }, v: number | null | undefined) {
          return v == null || this.price == null || v < this.price;
        },
        message: 'Promotional price must be lower than the regular price.',
      },
    },
    // Denormalised: lets us filter and sort on the price actually charged.
    effectivePrice: { type: Number, min: 0, index: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', index: true },
    images: { type: [ImageSchema], default: [] },
    variants: { type: [VariantSchema], default: [] },
    sku: { type: String, trim: true, uppercase: true },
    isFeatured: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    soldCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

ProductSchema.pre('validate', function (next) {
  const promo = this.promotionalPrice;
  this.effectivePrice = promo != null && promo > 0 && promo < this.price ? promo : this.price;
  next();
});

ProductSchema.index({ sku: 1 }, { unique: true, partialFilterExpression: { sku: { $type: 'string' } } });
ProductSchema.index(
  { 'variants.sku': 1 },
  { unique: true, partialFilterExpression: { 'variants.sku': { $type: 'string' } } },
);
ProductSchema.index({ isActive: 1, createdAt: -1 });
ProductSchema.index({ isActive: 1, isFeatured: 1 });
ProductSchema.index({ isActive: 1, isNewArrival: 1 });
ProductSchema.index({ soldCount: -1 });

export type ProductDoc = InferSchemaType<typeof ProductSchema>;

const Product: Model<ProductDoc> = mongoose.models.Product || mongoose.model<ProductDoc>('Product', ProductSchema);
export default Product;
