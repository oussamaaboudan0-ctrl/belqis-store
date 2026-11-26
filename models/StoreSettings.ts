import mongoose, { Schema, InferSchemaType, Model } from 'mongoose';
import { DEFAULT_SETTINGS } from '../lib/settings-defaults';

const ImageField = {
  url: { type: String, default: '' },
  publicId: { type: String, default: '' },
};

const StoreSettingsSchema = new Schema(
  {
    key: { type: String, default: 'main', unique: true },
    brandName: { type: String, default: DEFAULT_SETTINGS.brandName, trim: true },
    brandNameAr: { type: String, default: DEFAULT_SETTINGS.brandNameAr, trim: true },
    logo: ImageField,
    heroImage: ImageField,
    email: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    whatsapp: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    instagramUrl: { type: String, default: '', trim: true },
    primaryCity: { type: String, default: DEFAULT_SETTINGS.primaryCity, trim: true },
    deliveryFeePrimary: { type: Number, default: DEFAULT_SETTINGS.deliveryFeePrimary, min: 0 },
    deliveryFeeOther: { type: Number, default: DEFAULT_SETTINGS.deliveryFeeOther, min: 0 },
    freeDeliveryThreshold: { type: Number, default: DEFAULT_SETTINGS.freeDeliveryThreshold, min: 0 },
    currency: { type: String, default: 'MAD' },
    languages: { type: [String], enum: ['fr', 'ar'], default: ['fr', 'ar'] },
    lowStockThreshold: { type: Number, default: DEFAULT_SETTINGS.lowStockThreshold, min: 0 },
    storeInfo: {
      fr: { type: String, default: DEFAULT_SETTINGS.storeInfo.fr },
      ar: { type: String, default: DEFAULT_SETTINGS.storeInfo.ar },
    },
  },
  { timestamps: true },
);

export type StoreSettingsDoc = InferSchemaType<typeof StoreSettingsSchema>;

const StoreSettings: Model<StoreSettingsDoc> =
  mongoose.models.StoreSettings || mongoose.model<StoreSettingsDoc>('StoreSettings', StoreSettingsSchema);
export default StoreSettings;
