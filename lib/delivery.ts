export type DeliveryZone = 'primary' | 'other';

export interface DeliveryConfig {
  primaryCity: string;
  deliveryFeePrimary: number;
  deliveryFeeOther: number;
  freeDeliveryThreshold: number;
}

export function computeDeliveryFee(subtotal: number, zone: DeliveryZone, cfg: DeliveryConfig) {
  if (subtotal <= 0) return 0;
  if (cfg.freeDeliveryThreshold > 0 && subtotal >= cfg.freeDeliveryThreshold) return 0;
  return zone === 'primary' ? cfg.deliveryFeePrimary : cfg.deliveryFeeOther;
}
