import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';

const SubscriberSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  },
  { timestamps: true },
);

export type SubscriberDoc = InferSchemaType<typeof SubscriberSchema>;

const Subscriber: Model<SubscriberDoc> =
  mongoose.models.Subscriber || mongoose.model<SubscriberDoc>('Subscriber', SubscriberSchema);
export default Subscriber;
