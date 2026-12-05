import { Heart, Plus, Star } from 'lucide-react-native';
import React from 'react';
import { Pressable, View } from 'react-native';
import { Badge, Card, IconButton, IconTile, Stepper, styles, T } from '@/components/ui';
import { formatMoney, SECTOR_LABELS, type Product, type Storefront } from '@/domain';
import { go, useAction, useApp, useData } from '@/lib/app';
import { useCart } from '@/lib/cart';
import { placeOf, SECTOR_ICONS } from '@/lib/helpers';
import { useTheme } from '@/lib/theme';

export const shopPath = (shop: Storefront) =>
  shop.sector === 'services' ? `/provider/${shop.slug}` : `/shop/${shop.slug}`;

export function ShopCard({ shop, wide }: { shop: Storefront; wide?: boolean }) {
  const theme = useTheme();
  const partner = useData(['partner', shop.partnerId], (s) => s.partners.get(shop.partnerId));
  const Icon = SECTOR_ICONS[shop.sector];
  const brand = ['food', 'services', 'health'].includes(shop.sector);
  const look = brand
    ? theme.tones.brand
    : { bg: theme.dark ? '#1E2F70' : '#EDF0FA', fg: theme.dark ? '#A9BFFF' : theme.primary };
  return (
    <Card
      onPress={() => go(shopPath(shop))}
      label={shop.name}
      style={[{ padding: 8 }, wide && { width: 252 }]}
    >
      <View style={[styles.center, { height: 118, borderRadius: 18, backgroundColor: look.bg }]}>
        <Icon size={46} color={look.fg} strokeWidth={1.6} />
        <View style={{ position: 'absolute', top: 10, left: 10 }}>
          {shop.sector === 'health' ? <Badge label="Bientôt disponible" tone="warning" /> : null}
        </View>
      </View>
      <View style={{ padding: 8, gap: 2 }}>
        <View style={[styles.row, { gap: 6 }]}>
          <T v="strong" numberOfLines={1} style={{ flex: 1 }}>
            {shop.name}
          </T>
          {partner.data?.ratingAverage ? <Rating value={partner.data.ratingAverage} /> : null}
        </View>
        <T v="small" color="secondary" numberOfLines={1}>
          {SECTOR_LABELS[shop.sector]} ·{' '}
          {placeOf({
            districtId: shop.districtId,
            cityId: shop.districtId ? undefined : shop.cityId,
          })}
        </T>
      </View>
    </Card>
  );
}

export function Rating({ value, count }: { value: number; count?: number }) {
  const theme = useTheme();
  return (
    <View style={[styles.row, { gap: 4 }]} accessibilityLabel={`Note ${value} sur 5`}>
      <Star size={12} color={theme.star} fill={theme.star} />
      <T v="small" style={{ fontWeight: '600' }}>
        {value.toFixed(1).replace('.', ',')}
      </T>
      {count !== undefined ? (
        <T v="small" color="secondary">
          · {count} avis
        </T>
      ) : null}
    </View>
  );
}

export function FavoriteButton({ partnerId }: { partnerId: string }) {
  const { user } = useApp();
  const favorites = useData(['favorites'], (s) => s.account.listFavorites(), !!user);
  const active = favorites.data?.some((f) => f.partnerId === partnerId);
  const toggle = useAction((s) => s.account.toggleFavorite(partnerId));
  return (
    <IconButton
      icon={Heart}
      kind={active ? 'primary' : 'surface'}
      label={active ? 'Retirer des favoris' : 'Ajouter aux favoris'}
      onPress={() => toggle.mutate(undefined)}
    />
  );
}

/** Contrôle d'ajout au panier : bouton rond, puis compteur. */
export function AddToCart({
  product,
  shopName,
  cityId,
}: {
  product: Product;
  shopName: string;
  cityId: string;
}) {
  const quantity = useCart((s) => s.items.find((i) => i.productId === product.id)?.quantity ?? 0);
  const setQuantity = useCart((s) => s.setQuantity);
  const set = (value: number) => setQuantity(product, shopName, cityId, value);
  if (product.status !== 'available') return <Badge label="Épuisé" tone="neutral" />;
  if (quantity === 0) {
    return (
      <IconButton
        icon={Plus}
        kind="primary"
        label={`Ajouter ${product.name}`}
        onPress={() => set(1)}
      />
    );
  }
  return <Stepper value={quantity} onChange={set} label={product.name} />;
}

export function ProductRow({
  product,
  shopName,
  cityId,
  disabled,
  showShop,
}: {
  product: Product;
  shopName: string;
  cityId: string;
  disabled?: boolean;
  showShop?: boolean;
}) {
  const details = [
    showShop ? shopName : product.description,
    product.madeToOrder && product.leadTimeMinutes ? `${product.leadTimeMinutes} min` : null,
  ];
  // Deux zones voisines et non imbriquées : sur le web, un appui imbriqué ouvrirait aussi la fiche.
  return (
    <Card style={[styles.row, { gap: 12, padding: 12 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={product.name}
        onPress={() => go(`/product/${product.id}`)}
        style={[styles.row, { flex: 1, gap: 12 }]}
      >
        <IconTile icon={SECTOR_ICONS[product.sector]} size={68} round={false} />
        <View style={{ flex: 1, gap: 1 }}>
          <T v="strong">{product.name}</T>
          <T v="small" color="secondary" numberOfLines={2}>
            {details.filter(Boolean).join(' · ')}
          </T>
          {product.allergens?.length ? (
            <T v="tiny" color="star">
              Contient : {product.allergens.join(', ').toLowerCase()}
            </T>
          ) : null}
          <T v="medium" style={{ marginTop: 2 }}>
            {formatMoney(product.price)}
          </T>
        </View>
      </Pressable>
      {disabled ? null : <AddToCart product={product} shopName={shopName} cityId={cityId} />}
    </Card>
  );
}
