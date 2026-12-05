'use client';

import { Heart, Plus, Star } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { Badge, Button, cx, IconButton, Stepper } from '@/components/ui';
import { formatMoney, SECTOR_LABELS, type Product, type Sector, type Storefront } from '@/domain';
import { cart, useCart } from '@/lib/cart';
import { placeOf } from '@/lib/format';
import { SECTOR_ICONS } from '@/lib/icons';
import { useAction, useApp, useData } from '@/lib/providers';

export const shopPath = (shop: Pick<Storefront, 'slug'>) => `/p/${shop.slug}`;

/** Pharmacie : visible mais commande désactivée (décision Q6). */
export const isComingSoon = (sector: Sector) => sector === 'health';

const LOOKS = [
  'bg-teal-50 text-teal-700 dark:bg-teal-900 dark:text-teal-100',
  'bg-navy-50 text-navy dark:bg-navy-700 dark:text-navy-100',
  'bg-warning-50 text-warning',
];

export function Rating({ value, count }: { value: number; count?: number }) {
  return (
    <span
      className="inline-flex items-center gap-1 text-sm"
      aria-label={`Note ${value.toFixed(1)} sur 5`}
    >
      <Star className="size-3.5 fill-warning text-warning" aria-hidden />
      <span className="font-semibold">{value.toFixed(1).replace('.', ',')}</span>
      {count !== undefined ? <span className="text-text-secondary">({count} avis)</span> : null}
    </span>
  );
}

export function SectorVisual({
  sector,
  index = 0,
  className,
}: {
  sector: Sector;
  index?: number;
  className?: string;
}) {
  const Icon = SECTOR_ICONS[sector];
  return (
    <div
      className={cx(
        'flex items-center justify-center rounded-xl',
        LOOKS[index % LOOKS.length],
        className,
      )}
    >
      <Icon className="size-10" strokeWidth={1.6} aria-hidden />
    </div>
  );
}

export function StorefrontCard({ shop, index = 0 }: { shop: Storefront; index?: number }) {
  const partner = useData(['partner', shop.partnerId], (s) => s.partners.get(shop.partnerId));
  const p = partner.data;
  const open = p ? p.isAvailable && !p.isPaused : undefined;
  return (
    <Link
      href={shopPath(shop)}
      className="group flex flex-col rounded-2xl border border-border bg-surface p-2 transition-shadow hover:shadow-md"
    >
      <div className="relative">
        <SectorVisual sector={shop.sector} index={index} className="h-32" />
        <span className="absolute left-2 top-2">
          {isComingSoon(shop.sector) ? (
            <Badge tone="warning">Bientôt disponible</Badge>
          ) : open !== undefined ? (
            <Badge tone={open ? 'success' : 'neutral'}>
              {open ? 'Ouvert' : p?.isPaused ? 'En pause' : 'Fermé'}
            </Badge>
          ) : null}
        </span>
      </div>
      <div className="flex flex-col gap-0.5 p-2">
        <p className="truncate font-semibold group-hover:text-link">{shop.name}</p>
        <p className="truncate text-sm text-text-secondary">
          {SECTOR_LABELS[shop.sector]},{' '}
          {placeOf({ districtId: shop.districtId, cityId: shop.cityId })}
        </p>
        {p?.ratingAverage ? (
          <Rating value={p.ratingAverage} count={p.ratingCount} />
        ) : (
          <span className="text-sm text-text-secondary">Nouveau</span>
        )}
      </div>
    </Link>
  );
}

export function FavoriteButton({ partnerId }: { partnerId: string }) {
  const { user } = useApp();
  const favorites = useData(
    ['favorites'],
    (s) => s.account.listFavorites(),
    user?.role === 'client',
  );
  const active = favorites.data?.some((f) => f.partnerId === partnerId) ?? false;
  const toggle = useAction((s) => s.account.toggleFavorite(partnerId), {
    onSuccess: () => void favorites.refetch(),
  });
  if (user?.role !== 'client') return null;
  return (
    <IconButton
      icon={Heart}
      label={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      aria-pressed={active}
      className={active ? 'text-danger' : undefined}
      onClick={() => toggle.mutate(undefined)}
    />
  );
}

/** Bouton d'ajout au panier, puis sélecteur de quantité une fois l'article ajouté. */
export function AddToCart({
  product,
  partnerName,
  cityId,
  disabled,
}: {
  product: Product;
  partnerName: string;
  cityId: string;
  disabled?: boolean;
}) {
  const { items, cityId: cartCity } = useCart();
  const { showToast } = useApp();
  const line = items.find((i) => i.productId === product.id);
  const unavailable =
    product.status !== 'available' || (!product.madeToOrder && product.stock <= 0);
  if (disabled || unavailable) {
    return <Badge>{unavailable ? 'Indisponible' : 'Bientôt disponible'}</Badge>;
  }
  if (line) {
    return (
      <Stepper
        value={line.quantity}
        max={line.max}
        label={product.name}
        onChange={(q) => cart.setQuantity(product, partnerName, cityId, q)}
      />
    );
  }
  return (
    <Button
      size="sm"
      kind="secondary"
      icon={Plus}
      onClick={() => {
        if (cartCity && cartCity !== cityId)
          showToast('Panier recommencé : un panier ne mélange pas deux villes.');
        cart.setQuantity(product, partnerName, cityId, 1);
      }}
    >
      Ajouter
    </Button>
  );
}

export function ProductRow({
  product,
  partnerName,
  cityId,
  disabled,
}: {
  product: Product;
  partnerName: string;
  cityId: string;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-4 py-3">
      <Link
        href={`/produits/${product.id}`}
        className="flex min-w-0 flex-1 items-center gap-4 hover:text-link"
      >
        <SectorVisual sector={product.sector} className="size-16 shrink-0" />
        <div className="min-w-0">
          <p className="font-medium">{product.name}</p>
          <p className="line-clamp-2 text-sm text-text-secondary">{product.description}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-semibold">{formatMoney(product.price)}</span>
            {product.madeToOrder ? (
              <Badge tone="info">
                Sur commande{product.leadTimeMinutes ? `, ${product.leadTimeMinutes} min` : ''}
              </Badge>
            ) : product.stock > 0 && product.stock <= 5 ? (
              <Badge tone="warning">Plus que {product.stock}</Badge>
            ) : null}
          </p>
        </div>
      </Link>
      <AddToCart product={product} partnerName={partnerName} cityId={cityId} disabled={disabled} />
    </div>
  );
}
