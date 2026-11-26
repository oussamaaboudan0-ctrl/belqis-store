import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';

const AdminSchema = new Schema(
  {
    name: { type: String, trim: true, default: 'Admin' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['admin'], default: 'admin' },
    failedAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },
  },
  { timestamps: true },
);

export type AdminDoc = InferSchemaType<typeof AdminSchema>;

const Admin: Model<AdminDoc> = mongoose.models.Admin || mongoose.model<AdminDoc>('Admin', AdminSchema);
export default Admin;
