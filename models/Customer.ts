import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';

const CustomerSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    city: { type: String, trim: true },
    address: { type: String, trim: true },
    ordersCount: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastOrderAt: { type: Date },
  },
  { timestamps: true },
);

export type CustomerDoc = InferSchemaType<typeof CustomerSchema>;

const Customer: Model<CustomerDoc> =
  mongoose.models.Customer || mongoose.model<CustomerDoc>('Customer', CustomerSchema);
export default Customer;
