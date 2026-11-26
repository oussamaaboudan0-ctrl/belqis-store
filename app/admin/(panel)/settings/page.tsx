import { getSettings } from '@/lib/data';
import { SettingsForm } from '@/components/admin/SettingsForm';

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-semibold">Paramètres</h1>
        <p className="text-sm text-ink-muted">Informations de la boutique, livraison et langues.</p>
      </div>
      <SettingsForm
        defaultValues={{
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
          lowStockThreshold: s.lowStockThreshold,
          languages: s.languages,
          storeInfoFr: s.storeInfo.fr,
          storeInfoAr: s.storeInfo.ar,
        }}
      />
    </div>
  );
}
