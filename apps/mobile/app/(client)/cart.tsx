import { MapPin, Route, ShoppingBag, Store } from 'lucide-react-native';
import React, { useState } from 'react';
import { View } from 'react-native';
import {
  Async,
  Badge,
  Button,
  Card,
  Chips,
  Divider,
  Hero,
  IconTile,
  KeyValue,
  Notice,
  Row,
  Screen,
  Stepper,
  styles,
  T,
} from '@/components/ui';
import { formatMoney, PAYMENT_METHOD_LABELS, type PaymentMethod } from '@/domain';
import { go, useAction, useData, useUser } from '@/lib/app';
import { cartByShop, useCart } from '@/lib/cart';
import { placeOf } from '@/lib/helpers';

const METHODS: PaymentMethod[] = ['mpesa', 'airtel', 'orange', 'cash'];

export default function CartScreen() {
  const user = useUser();
  const { items, change, clear } = useCart();
  const shops = cartByShop(items);
  const lines = items.map((i) => ({ productId: i.productId, quantity: i.quantity }));
  const addresses = useData(['addresses'], (s) => s.account.listAddresses(), !!user.id);
  const wallets = useData(['wallets'], (s) => s.account.listWallets(), !!user.id);
  const estimate = useData(['estimate', lines], (s) => s.orders.estimate(lines), lines.length > 0);
  const [picked, setPicked] = useState<PaymentMethod>();
  const address = addresses.data?.find((a) => a.isDefault);
  const method = picked ?? wallets.data?.find((w) => w.isDefault)?.method ?? 'mpesa';

  const order = useAction(
    (s) => {
      if (!address) throw new Error('Ajoutez une adresse de livraison.');
      const { id: _id, userId: _user, isDefault: _default, kind: _kind, ...snapshot } = address;
      const notes = items.filter((i) => i.note).map((i) => `${i.name} : ${i.note}`);
      return s.orders.create({
        lines,
        deliveryAddress: snapshot,
        paymentMethod: method,
        notes: notes.join('. ') || undefined,
        channel: 'mobile',
      });
    },
    {
      onSuccess: (created) => {
        clear();
        go(
          created.status === 'payment_pending'
            ? `/payment/${created.id}`
            : `/confirmed/${created.id}`,
        );
      },
    },
  );

  if (items.length === 0) {
    return (
      <Screen tab title="Mon panier">
        <Hero
          icon={ShoppingBag}
          size={150}
          title="Votre panier est vide"
          text="Ajoutez des articles d'un ou plusieurs commerces : un seul coursier vous livre tout."
          action="Explorer les commerces"
          onAction={() => go('/shops')}
        />
      </Screen>
    );
  }

  return (
    <Screen tab title="Mon panier">
      <Card style={{ gap: 12 }}>
        {shops.map((shop, index) => (
          <View key={shop.id} style={{ gap: 12 }}>
            {index > 0 ? <Divider /> : null}
            <View style={[styles.row, { gap: 8 }]}>
              <Store size={15} color="#258675" />
              <T v="medium" style={{ flex: 1 }}>
                {shop.name}
              </T>
              <Badge label={`Arrêt ${index + 1}`} tone="brand" />
            </View>
            {shop.items.map((item) => (
              <View key={item.productId} style={[styles.row, { gap: 12 }]}>
                <IconTile
                  icon={ShoppingBag}
                  tone={index % 2 ? 'navy' : 'brand'}
                  size={48}
                  round={false}
                />
                <View style={{ flex: 1 }}>
                  <T v="medium">{item.name}</T>
                  <T v="small" color="secondary">
                    {formatMoney(item.unitPrice)}
                  </T>
                </View>
                <Stepper
                  value={item.quantity}
                  max={item.max}
                  label={item.name}
                  onChange={(q) => change(item.productId, q)}
                />
              </View>
            ))}
          </View>
        ))}
      </Card>
      {shops.length > 1 ? (
        <Notice icon={Route}>
          {shops.length}{' '}
          {
            "points d'enlèvement : un seul coursier passe chez chaque commerce, puis chez vous. Chaque commerce confirme sa part."
          }
        </Notice>
      ) : null}
      <Card style={{ paddingVertical: 4 }}>
        {address ? (
          <Row
            icon={MapPin}
            tone="navy"
            title={`Livrer : ${address.label ?? 'adresse'}`}
            subtitle={`${address.line}, ${placeOf({ cityId: address.cityId })}`}
            onPress={() => go('/addresses')}
            right={
              <T v="small" color="link">
                Modifier
              </T>
            }
          />
        ) : (
          <Row
            icon={MapPin}
            tone="warning"
            title="Ajouter une adresse de livraison"
            onPress={() => go('/address')}
          />
        )}
      </Card>
      <T v="strong">Paiement</T>
      <Chips
        scroll
        outline
        value={method}
        onChange={setPicked}
        options={METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] }))}
      />
      <Async query={estimate} rows={1}>
        {(e) => (
          <Card>
            <KeyValue label="Sous-total" value={e.subtotal} />
            <KeyValue
              label={`Livraison, ${e.pickupCount} arrêt${e.pickupCount > 1 ? 's' : ''}`}
              value={e.deliveryFee}
            />
            <View style={{ marginVertical: 6 }}>
              <Divider />
            </View>
            <KeyValue strong label="Total estimé" value={e.total} />
          </Card>
        )}
      </Async>
      <Button
        title={`${method === 'cash' ? 'Commander' : 'Payer et commander'}${estimate.data ? ` · ${formatMoney(estimate.data.total)}` : ''}`}
        disabled={!address || !estimate.data}
        loading={order.isPending}
        onPress={() => order.mutate(undefined)}
      />
    </Screen>
  );
}
