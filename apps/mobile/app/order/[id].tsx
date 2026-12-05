import { useLocalSearchParams } from 'expo-router';
import { Check, CircleHelp, FileText, RotateCcw, Star, X } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { MapScreen } from '@/components/MapArt';
import { ContactCard, OrderLines, orderSteps, PinCard } from '@/components/order';
import {
  Async,
  Button,
  Card,
  Hero,
  IconTile,
  List,
  Row,
  Screen,
  styles,
  T,
  Timeline,
} from '@/components/ui';
import {
  CLIENT_CANCELLABLE_ORDER_STATUSES,
  formatMoney,
  ORDER_STATUS,
  PAYMENT_METHOD_LABELS,
  type Order,
} from '@/domain';
import { confirm, go, useAction, useApp, useData, useServices } from '@/lib/app';
import { useCart } from '@/lib/cart';
import { relativeDay, timeOf } from '@/lib/helpers';

export default function OrderScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const query = useData(['order', id], (s) => s.orders.get(id));
  const order = query.data;
  if (!order) {
    return (
      <Screen title="Commande">
        <Async query={query}>{() => null}</Async>
      </Screen>
    );
  }
  if (order.status === 'rejected') {
    return (
      <Screen title={order.reference}>
        <Hero
          icon={X}
          tone="danger"
          size={150}
          title="Commande non acceptée"
          text={`Le commerce ne peut pas préparer votre commande pour le moment.${order.paymentMethod === 'cash' ? '' : ` Votre paiement ${PAYMENT_METHOD_LABELS[order.paymentMethod]} est remboursé.`}`}
          action="Voir d'autres commerces"
          onAction={() => go('/shops')}
        />
      </Screen>
    );
  }
  return ['delivered', 'cancelled'].includes(order.status) ? (
    <Finished order={order} />
  ) : (
    <Tracking order={order} />
  );
}

function Tracking({ order }: { order: Order }) {
  const cancel = useAction((s) => s.orders.cancel(order.id), { success: 'Commande annulée' });
  const courier = order.delivery?.courierName;
  const title = {
    pending: 'En attente de réponse',
    confirmed: 'Commande acceptée',
    preparing: 'En préparation',
    pickup_ready: 'Prête, le coursier arrive',
    in_transit: 'Arrivée dans 12 min',
  }[order.status as string];
  return (
    <MapScreen
      pill={`${order.kind === 'parcel' ? 'Colis' : 'Commande'} ${order.reference}`}
      height={300}
      footer={
        CLIENT_CANCELLABLE_ORDER_STATUSES.includes(order.status) ? (
          <Button
            title="Annuler la commande"
            kind="danger"
            loading={cancel.isPending}
            onPress={() =>
              confirm(
                'Annuler la commande',
                "La préparation n'a pas commencé : l'annulation est possible.",
                'Annuler la commande',
                () => cancel.mutate(undefined),
              )
            }
          />
        ) : undefined
      }
    >
      <View>
        <T v="small" color="link" style={styles.sectionLabel}>
          {ORDER_STATUS[order.status].label}
        </T>
        <View style={[styles.row, { justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }]}>
          <T v="title">{title ?? ORDER_STATUS[order.status].label}</T>
          <T v="small" color="secondary">
            {formatMoney(order.total)} · {PAYMENT_METHOD_LABELS[order.paymentMethod]}
          </T>
        </View>
      </View>
      {courier ? (
        <ContactCard
          name={courier}
          subtitle="Coursier"
          phone={order.delivery?.courierPhone}
          chat={{ kind: 'client_courier', context: { kind: 'order', id: order.id } }}
        />
      ) : null}
      <PinCard pin={order.deliveryPin} />
      <Card>
        <Timeline steps={orderSteps(order)} />
      </Card>
      <OrderLines order={order} />
      <Problem order={order} />
    </MapScreen>
  );
}

function Finished({ order }: { order: Order }) {
  const services = useServices();
  const { showToast } = useApp();
  const setQuantity = useCart((s) => s.setQuantity);
  const delivered = order.status === 'delivered';
  const last = order.history[order.history.length - 1];
  const reorder = async () => {
    let added = 0;
    for (const item of order.items) {
      const product = item.productId
        ? await services.catalog.getProduct(item.productId).catch(() => null)
        : null;
      if (product?.status !== 'available') continue;
      const shop = order.partnerOrders.find((po) => po.partnerId === item.partnerId);
      setQuantity(product, shop?.partnerName ?? '', order.cityId, item.quantity);
      added += 1;
    }
    showToast(
      added ? `${added} article(s) ajouté(s) au panier` : 'Ces articles ne sont plus disponibles',
    );
    if (added) go('/cart');
  };
  return (
    <Screen
      title={order.reference}
      footer={
        delivered ? (
          <Button
            title="Donner mon avis"
            icon={Star}
            onPress={() => go(`/review/order/${order.id}`)}
          />
        ) : undefined
      }
    >
      <Card style={[styles.row, { gap: 12 }]}>
        <View style={{ flex: 1 }}>
          <T v="strong">{ORDER_STATUS[order.status].label}</T>
          <T v="small" color="secondary">
            {last ? `${relativeDay(last.at)}, ${timeOf(last.at)}` : ''}
            {order.delivery?.courierName ? ` · ${order.delivery.courierName}` : ''}
          </T>
        </View>
        <IconTile icon={delivered ? Check : X} tone={delivered ? 'brand' : 'neutral'} />
      </Card>
      <OrderLines order={order} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {delivered ? (
          <Button
            style={{ flex: 1 }}
            small
            kind="secondary"
            icon={FileText}
            title="Reçu PDF"
            onPress={() => go(`/receipt/order/${order.id}`)}
          />
        ) : null}
        {order.items.length > 0 ? (
          <Button
            style={{ flex: 1 }}
            small
            kind="secondary"
            icon={RotateCcw}
            title="Recommander"
            onPress={() => void reorder()}
          />
        ) : null}
      </View>
      {delivered ? (
        <List>
          <Row
            icon={FileText}
            tone="navy"
            title="Facture"
            subtitle="Document PDF"
            onPress={() => go(`/receipt/invoice/${order.id}`)}
          />
        </List>
      ) : null}
      <Problem order={order} />
    </Screen>
  );
}

const Problem = ({ order }: { order: Order }) => (
  <List>
    <Row
      icon={CircleHelp}
      tone="warning"
      title="Signaler un problème"
      subtitle="Article manquant, retard, erreur"
      onPress={() => go(`/problem?kind=order&id=${order.id}`)}
    />
  </List>
);
