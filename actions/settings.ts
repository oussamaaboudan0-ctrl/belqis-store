'use server';

import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/lib/auth';
import { connectDB } from '@/lib/mongodb';
import { deleteImages } from '@/lib/cloudinary';
import { settingsSchema } from '@/lib/validators';
import StoreSettings from '@/models/StoreSettings';
import { describeError, fail } from './helpers';
import type { ActionResult } from '@/types';

export async function saveSettings(raw: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
    const s = settingsSchema.parse(raw);
    await connectDB();

    const previous = await StoreSettings.findOne({ key: 'main' });
    await StoreSettings.findOneAndUpdate(
      { key: 'main' },
      {
        $set: {
          brandName: s.brandName,
          brandNameAr: s.brandNameAr,
          logo: s.logo,
          heroImage: s.heroImage,
          email: s.email,
          phone: s.phone,
          whatsapp: s.whatsapp,
          address: s.address,
          instagramUrl: s.instagramUrl,
          primaryCity: s.primaryCity,
          deliveryFeePrimary: s.deliveryFeePrimary,
          deliveryFeeOther: s.deliveryFeeOther,
          freeDeliveryThreshold: s.freeDeliveryThreshold,
          currency: 'MAD',
          lowStockThreshold: s.lowStockThreshold,
          languages: s.languages,
          storeInfo: { fr: s.storeInfoFr, ar: s.storeInfoAr },
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );

    const stale: string[] = [];
    if (previous?.logo?.publicId && previous.logo.publicId !== s.logo.publicId) stale.push(previous.logo.publicId);
    if (previous?.heroImage?.publicId && previous.heroImage.publicId !== s.heroImage.publicId) {
      stale.push(previous.heroImage.publicId);
    }
    await deleteImages(stale);

    revalidatePath('/', 'layout');
    return { ok: true };
  } catch (err) {
    return fail(describeError(err));
  }
}
