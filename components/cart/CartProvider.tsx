'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { computeDeliveryFee, DeliveryConfig, DeliveryZone } from '@/lib/delivery';

export interface CartItem {
  key: string;
  productId: string;
  slug: string;
  name: string;
  image: string;
  size: string;
  color: string;
  colorHex: string;
  unitPrice: number;
  oldPrice?: number;
  quantity: number;
  maxStock: number;
}

interface CartContextValue {
  items: CartItem[];
  hydrated: boolean;
  count: number;
  subtotal: number;
  deliveryFee: number;
  total: number;
  zone: DeliveryZone;
  config: DeliveryConfig & { currency: string };
  setZone: (z: DeliveryZone) => void;
  addItem: (item: Omit<CartItem, 'key'>) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
}

const STORAGE_KEY = 'belqis-cart-v1';
const CartContext = createContext<CartContextValue | null>(null);

export const cartKey = (productId: string, size: string, color: string) => `${productId}|${size}|${color}`;

interface Persisted {
  items: CartItem[];
  zone: DeliveryZone;
}

export function CartProvider({
  config,
  children,
}: {
  config: DeliveryConfig & { currency: string };
  children: React.ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [zone, setZoneState] = useState<DeliveryZone>('primary');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Persisted;
        if (Array.isArray(parsed.items)) setItems(parsed.items);
        if (parsed.zone === 'primary' || parsed.zone === 'other') setZoneState(parsed.zone);
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, zone } satisfies Persisted));
  }, [items, zone, hydrated]);

  // Keep several open tabs in sync.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue) as Persisted;
        setItems(parsed.items ?? []);
        setZoneState(parsed.zone ?? 'primary');
      } catch {
        /* ignore malformed data */
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const addItem = useCallback((item: Omit<CartItem, 'key'>) => {
    const key = cartKey(item.productId, item.size, item.color);
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (!existing) return [...prev, { ...item, key, quantity: Math.min(item.quantity, item.maxStock) }];
      return prev.map((i) =>
        i.key === key
          ? { ...i, ...item, key, quantity: Math.min(i.quantity + item.quantity, item.maxStock) }
          : i,
      );
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, quantity: Math.max(1, Math.min(quantity, i.maxStock)) } : i)),
    );
  }, []);

  const removeItem = useCallback((key: string) => setItems((prev) => prev.filter((i) => i.key !== key)), []);
  const clear = useCallback(() => setItems([]), []);
  const setZone = useCallback((z: DeliveryZone) => setZoneState(z), []);

  const value = useMemo<CartContextValue>(() => {
    const subtotal = items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);
    const deliveryFee = computeDeliveryFee(subtotal, zone, config);
    return {
      items,
      hydrated,
      count: items.reduce((n, i) => n + i.quantity, 0),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      zone,
      config,
      setZone,
      addItem,
      updateQuantity,
      removeItem,
      clear,
    };
  }, [items, hydrated, zone, config, setZone, addItem, updateQuantity, removeItem, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
