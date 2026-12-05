'use client';

import { useSyncExternalStore } from 'react';
import type { Product } from '@/domain';

export interface CartItem {
  productId: string;
  partnerId: string;
  partnerName: string;
  name: string;
  unitPrice: number;
  quantity: number;
  max: number;
  note?: string;
}

interface CartState {
  items: CartItem[];
  cityId: string | null;
}

/** Même clé et même forme que le panier mobile. */
const KEY = 'kabi_cart_v1';
const EMPTY: CartState = { items: [], cityId: null };
let state: CartState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored) state = (JSON.parse(stored) as { state: CartState }).state ?? EMPTY;
  } catch {
    state = EMPTY;
  }
}

function set(next: CartState) {
  state = next;
  window.localStorage.setItem(KEY, JSON.stringify({ state }));
  listeners.forEach((l) => l());
}

export const cart = {
  setQuantity(product: Product, partnerName: string, cityId: string, quantity: number) {
    load();
    // Un panier ne mélange pas deux villes : changer de ville le recommence.
    const items = state.cityId && state.cityId !== cityId ? [] : state.items;
    const max = product.madeToOrder ? 20 : product.stock;
    const others = items.filter((i) => i.productId !== product.id);
    if (quantity <= 0) return set({ items: others, cityId: others.length ? cityId : null });
    const previous = items.find((i) => i.productId === product.id);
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
    set({
      items: previous ? items.map((i) => (i === previous ? item : i)) : [...items, item],
      cityId,
    });
  },
  change(productId: string, quantity: number) {
    load();
    const items = state.items
      .map((i) => (i.productId === productId ? { ...i, quantity: Math.min(quantity, i.max) } : i))
      .filter((i) => i.quantity > 0);
    set({ items, cityId: items.length ? state.cityId : null });
  },
  setNote(productId: string, note: string) {
    load();
    set({
      ...state,
      items: state.items.map((i) => (i.productId === productId ? { ...i, note } : i)),
    });
  },
  clear() {
    set(EMPTY);
  },
};

export function useCart(): CartState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => {
      load();
      return state;
    },
    () => EMPTY,
  );
}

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
