import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';

const ReviewSchema = new Schema(
  {
    // Optional: a review without a product is a store-wide testimonial.
    product: { type: Schema.Types.ObjectId, ref: 'Product', index: true },
    source: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    name: { type: String, trim: true, default: '', maxlength: 80 },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    comment: { type: String, trim: true, default: '', maxlength: 1500 },
    // Screenshot of a message / Instagram comment, uploaded by the admin.
    screenshot: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    showOnHome: { type: Boolean, default: false },
    isApproved: { type: Boolean, default: false },
  },
  { timestamps: true },
);

ReviewSchema.index({ product: 1, isApproved: 1, createdAt: -1 });
ReviewSchema.index({ isApproved: 1, showOnHome: 1, createdAt: -1 });
ReviewSchema.index({ createdAt: -1 });

export type ReviewDoc = InferSchemaType<typeof ReviewSchema>;

const Review: Model<ReviewDoc> = mongoose.models.Review || mongoose.model<ReviewDoc>('Review', ReviewSchema);
export default Review;
