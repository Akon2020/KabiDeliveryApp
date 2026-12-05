import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type { Product } from '@/domain';

export interface CartItem {
  productId: string;
  partnerId: string;
  partnerName: string;
  name: string;
  unitPrice: number;
  quantity: number;
  /** Quantité maximale : stock, ou 20 pour un article préparé sur commande. */
  max: number;
  note?: string;
}

interface CartState {
  items: CartItem[];
  cityId: string | null;
  setQuantity: (product: Product, partnerName: string, cityId: string, quantity: number) => void;
  change: (productId: string, quantity: number) => void;
  setNote: (productId: string, note: string) => void;
  clear: () => void;
}

/** Panier multi-vendeurs : articles de plusieurs commerces d'une même ville. */
export const useCart = create<CartState>()((set) => ({
  items: [],
  cityId: null,
  setQuantity: (product, partnerName, cityId, quantity) =>
    set((state) => {
      // Un panier ne mélange pas deux villes : changer de ville le recommence.
      const items = state.cityId && state.cityId !== cityId ? [] : state.items;
      const max = product.madeToOrder ? 20 : product.stock;
      const others = items.filter((i) => i.productId !== product.id);
      const previous = items.find((i) => i.productId === product.id);
      if (quantity <= 0) return { items: others };
      const item: CartItem = {
        productId: product.id,
        partnerId: product.partnerId,
        partnerName,
        name: product.name,
        unitPrice: product.price.amount,
        quantity: Math.min(quantity, max),
        max,
        note: previous?.note,
      };
      const next = previous ? items.map((i) => (i === previous ? item : i)) : [...items, item];
      return { items: next, cityId };
    }),
  change: (productId, quantity) =>
    set((state) => ({
      items: state.items
        .map((i) => (i.productId === productId ? { ...i, quantity: Math.min(quantity, i.max) } : i))
        .filter((i) => i.quantity > 0),
    })),
  setNote: (productId, note) =>
    set((state) => ({
      items: state.items.map((i) => (i.productId === productId ? { ...i, note } : i)),
    })),
  clear: () => set({ items: [], cityId: null }),
}));

/*
 * Persistance du panier sur l'appareil. Écrite à la main : le middleware de zustand
 * utilise import.meta, que le bundle web d'Expo ne transforme pas.
 */
const CART_KEY = 'kabi_cart_v1';
AsyncStorage.getItem(CART_KEY)
  .then((stored) => {
    const saved = stored
      ? (JSON.parse(stored) as { state?: Pick<CartState, 'items' | 'cityId'> })
      : null;
    if (saved?.state && useCart.getState().items.length === 0) useCart.setState(saved.state);
  })
  .catch(() => {})
  .finally(() => {
    useCart.subscribe(({ items, cityId }) => {
      AsyncStorage.setItem(CART_KEY, JSON.stringify({ state: { items, cityId } })).catch(() => {});
    });
  });

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartTotal = (items: CartItem[]) =>
  items.reduce((n, i) => n + i.quantity * i.unitPrice, 0);

export function cartByShop(items: CartItem[]) {
  const shops = new Map<string, { id: string; name: string; items: CartItem[] }>();
  for (const item of items) {
    const shop = shops.get(item.partnerId) ?? {
      id: item.partnerId,
      name: item.partnerName,
      items: [],
    };
    shop.items.push(item);
    shops.set(item.partnerId, shop);
  }
  return [...shops.values()];
}
