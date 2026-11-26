import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';

import { ORDER_STATUSES, type OrderStatus } from '../lib/order-status';

export { ORDER_STATUSES };
export type { OrderStatus };

const OrderItemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    slug: { type: String },
    sku: { type: String },
    image: { type: String, default: '' },
    size: { type: String, required: true },
    color: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const OrderSchema = new Schema(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    customerRef: { type: Schema.Types.ObjectId, ref: 'Customer' },
    customer: {
      fullName: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      city: { type: String, required: true, trim: true },
      address: { type: String, required: true, trim: true },
    },
    items: {
      type: [OrderItemSchema],
      validate: [(v: unknown[]) => v.length > 0, 'An order needs at least one item.'],
    },
    subtotal: { type: Number, required: true, min: 0 },
    deliveryFee: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ['COD'], default: 'COD' },
    status: { type: String, enum: ORDER_STATUSES, default: 'PENDING', index: true },
    notes: { type: String, trim: true, default: '', maxlength: 500 },
    internalNotes: {
      type: [
        new Schema(
          {
            text: { type: String, required: true, maxlength: 1000 },
            author: { type: String },
            createdAt: { type: Date, default: Date.now },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    statusHistory: {
      type: [
        new Schema(
          {
            status: { type: String, enum: ORDER_STATUSES, required: true },
            at: { type: Date, default: Date.now },
            by: { type: String },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true },
);

OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ status: 1, createdAt: -1 });
OrderSchema.index({ 'customer.phone': 1 });

export type OrderDoc = InferSchemaType<typeof OrderSchema>;

const Order: Model<OrderDoc> = mongoose.models.Order || mongoose.model<OrderDoc>('Order', OrderSchema);
export default Order;
