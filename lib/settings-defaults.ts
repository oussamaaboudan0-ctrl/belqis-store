export type Locale = 'fr' | 'ar';

export const DEFAULT_SETTINGS = {
  brandName: 'Belqis Clothes',
  brandNameAr: 'بلقيس',
  logo: { url: '', publicId: '' },
  heroImage: { url: '', publicId: '' },
  email: '',
  phone: '',
  whatsapp: '',
  address: '',
  instagramUrl: '',
  primaryCity: 'Casablanca',
  deliveryFeePrimary: 25,
  deliveryFeeOther: 35,
  freeDeliveryThreshold: 600,
  currency: 'MAD',
  languages: ['fr', 'ar'] as Locale[],
  lowStockThreshold: 5,
  storeInfo: {
    fr: 'Belqis Clothes — boutique de mode au style élégant et intemporel.',
    ar: 'بلقيس — بوتيك أزياء بأسلوب أنيق وخالد.',
  },
};

export type SettingsShape = typeof DEFAULT_SETTINGS;
