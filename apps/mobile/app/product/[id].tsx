import { useLocalSearchParams } from 'expo-router';
import { CircleHelp, Clock, Package, Pencil, Store, User } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import { FavoriteButton, Rating } from '@/components/shop';
import {
  Async,
  Button,
  Card,
  Field,
  IconTile,
  Notice,
  Screen,
  Stepper,
  styles,
  T,
} from '@/components/ui';
import { formatMoney } from '@/domain';
import { back, useApp, useData } from '@/lib/app';
import { useCart } from '@/lib/cart';
import { placeOf, SECTOR_ICONS } from '@/lib/helpers';

export default function ProductScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { showToast } = useApp();
  const inCart = useCart((s) => s.items.find((i) => i.productId === id));
  const setQuantity = useCart((s) => s.setQuantity);
  const setNote = useCart((s) => s.setNote);
  const [quantity, setLocal] = useState(inCart?.quantity ?? 1);
  const [note, setLocalNote] = useState(inCart?.note ?? '');
  const query = useData(['product', id], async (s) => {
    const product = await s.catalog.getProduct(id);
    return { product, partner: await s.partners.get(product.partnerId) };
  });
  const data = query.data;
  const orderable =
    data?.product.status === 'available' &&
    data.product.sector !== 'health' &&
    data.partner.isAvailable &&
    !data.partner.isPaused;
  return (
    <Screen
      right={data ? <FavoriteButton partnerId={data.partner.id} /> : undefined}
      footer={
        data && orderable ? (
          <View style={[styles.row, { gap: 12 }]}>
            <Stepper
              min={1}
              max={data.product.madeToOrder ? 20 : data.product.stock}
              value={quantity}
              onChange={setLocal}
              label="la quantité"
            />
            <Button
              style={{ flex: 1 }}
              title={`${inCart ? 'Mettre à jour' : 'Ajouter'} · ${formatMoney(data.product.price.amount * quantity)}`}
              onPress={() => {
                setQuantity(data.product, data.partner.displayName, data.partner.cityId, quantity);
                if (note.trim()) setNote(id, note.trim());
                showToast('Panier mis à jour');
                back('/shops');
              }}
            />
          </View>
        ) : undefined
      }
    >
      <Async query={query}>
        {({ product, partner }) => {
          const facts = [
            product.madeToOrder && product.leadTimeMinutes
              ? { icon: Clock, value: `${product.leadTimeMinutes} min`, label: 'préparation' }
              : { icon: Package, value: String(product.stock), label: 'en stock' },
            product.portion ? { icon: User, value: product.portion, label: 'portion' } : null,
            product.allergens?.length
              ? { icon: CircleHelp, value: product.allergens.join(', '), label: 'allergène' }
              : null,
          ].flatMap((f) => f ?? []);
          return (
            <>
              <View style={{ alignItems: 'center', paddingVertical: 12 }}>
                <IconTile icon={SECTOR_ICONS[product.sector]} size={200} />
              </View>
              <View style={[styles.row, { gap: 6 }]}>
                <Store size={14} color="#258675" />
                <T v="small" color="link">
                  {partner.displayName} · {placeOf({ districtId: partner.districtId })}
                </T>
              </View>
              <View style={[styles.row, { justifyContent: 'space-between', gap: 12 }]}>
                <T v="display" style={{ flex: 1 }} accessibilityRole="header">
                  {product.name}
                </T>
                <T v="heading">{formatMoney(product.price)}</T>
              </View>
              {partner.ratingAverage ? (
                <Rating value={partner.ratingAverage} count={partner.ratingCount} />
              ) : null}
              <T color="secondary">{product.description}</T>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {facts.map((f) => (
                  <Card key={f.label} style={{ flex: 1, padding: 12, gap: 4 }}>
                    <f.icon size={18} color="#258675" />
                    <T v="small" style={{ fontWeight: '600' }}>
                      {f.value}
                    </T>
                    <T v="tiny" color="secondary">
                      {f.label}
                    </T>
                  </Card>
                ))}
              </View>
              {orderable ? (
                <Field
                  label="Remarque pour le commerce"
                  icon={Pencil}
                  placeholder="Par exemple : sans piment"
                  value={note}
                  onChangeText={setLocalNote}
                  maxLength={120}
                />
              ) : (
                <Notice tone="warning">
                  {product.sector === 'health'
                    ? 'La commande en pharmacie sera bientôt disponible.'
                    : "Cet article n'est pas disponible pour le moment."}
                </Notice>
              )}
            </>
          );
        }}
      </Async>
    </Screen>
  );
}
