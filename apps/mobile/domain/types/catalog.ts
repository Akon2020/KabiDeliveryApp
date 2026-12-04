import type { Id, IsoDateTime, Money } from './common';

/** Secteurs du marché virtuel (Note 1.5, Roadmap TASK-201). */
export type Sector =
  | 'food'
  | 'groceries'
  | 'electronics'
  | 'fashion'
  | 'spare_parts'
  | 'health'
  | 'home'
  | 'beauty'
  | 'services'
  | 'other';

export type ProductStatus = 'available' | 'withdrawn' | 'out_of_stock';

export interface ProductVariant {
  id: Id;
  label: string;
  price: Money;
  stock: number;
}

export interface Product {
  id: Id;
  partnerId: Id;
  sector: Sector;
  category: string;
  name: string;
  description: string;
  imageUrl?: string;
  price: Money;
  /** Stock réellement disponible à la vente (Conditions, gestion du stock). */
  stock: number;
  variants?: ProductVariant[];
  status: ProductStatus;
  /** Article préparé ou fabriqué sur commande. */
  madeToOrder: boolean;
  /** Délai de préparation annoncé, en minutes. */
  leadTimeMinutes?: number;
  /** Restaurants : portions, options, allergènes connus. */
  portion?: string;
  allergens?: string[];
  isFeatured: boolean;
  updatedAt: IsoDateTime;
}

export interface ServiceOffering {
  id: Id;
  partnerId: Id;
  name: string;
  description: string;
  pricing: { kind: 'fixed'; price: Money } | { kind: 'quote' } | { kind: 'from'; price: Money };
  durationMinutes?: number;
  isActive: boolean;
}

export interface Storefront {
  partnerId: Id;
  slug: string;
  name: string;
  tagline?: string;
  description?: string;
  logoUrl?: string;
  coverUrl?: string;
  sector: Sector;
  cityId: Id;
  districtId?: Id;
  isPublished: boolean;
}

export interface Promotion {
  id: Id;
  partnerId: Id;
  title: string;
  productIds: Id[];
  kind: 'headline' | 'discount';
  discountPercent?: number;
  startsAt: IsoDateTime;
  endsAt: IsoDateTime;
}
