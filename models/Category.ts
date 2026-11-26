import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';

const CategorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    translations: {
      ar: {
        name: { type: String, trim: true, default: '' },
        description: { type: String, trim: true, default: '' },
      },
    },
    image: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true },
);

CategorySchema.index({ sortOrder: 1, name: 1 });

export type CategoryDoc = InferSchemaType<typeof CategorySchema>;

const Category: Model<CategoryDoc> =
  mongoose.models.Category || mongoose.model<CategoryDoc>('Category', CategorySchema);
export default Category;
