import { MessageSquare, Phone } from 'lucide-react-native';
import React from 'react';
import { View } from 'react-native';
import { Avatar, Card, Divider, IconButton, KeyValue, styles, T } from '@/components/ui';
import { formatMoney, PAYMENT_METHOD_LABELS, type Conversation, type Order } from '@/domain';
import { go, useAction } from '@/lib/app';
import { call, timeOf } from '@/lib/helpers';
import { useTheme } from '@/lib/theme';

export function PinCard({ pin }: { pin?: string }) {
  const theme = useTheme();
  if (!pin) return null;
  return (
    <Card style={[styles.row, { backgroundColor: theme.primary, gap: 10 }]}>
      <View style={{ flex: 1 }}>
        <T v="medium" color="white">
          Code de remise
        </T>
        <T v="small" color="white">
          À donner au coursier à la réception
        </T>
      </View>
      <T
        v="display"
        color="white"
        style={{ letterSpacing: 6 }}
        accessibilityLabel={pin.split('').join(' ')}
      >
        {pin}
      </T>
    </Card>
  );
}

/** Interlocuteur avec message et appel. */
export function ContactCard({
  name,
  subtitle,
  phone,
  chat,
}: {
  name: string;
  subtitle: string;
  phone?: string;
  chat?: { kind: Conversation['kind']; context: Conversation['context'] };
}) {
  const open = useAction((s) => s.engagement.openConversation(chat ?? { kind: 'support' }), {
    onSuccess: (c) => go(`/chat/${c.id}`),
  });
  return (
    <Card style={[styles.row, { gap: 12 }]}>
      <Avatar name={name} />
      <View style={{ flex: 1 }}>
        <T v="strong">{name}</T>
        <T v="small" color="secondary">
          {subtitle}
        </T>
      </View>
      {chat ? (
        <IconButton
          icon={MessageSquare}
          kind="muted"
          label={`Écrire à ${name}`}
          onPress={() => open.mutate(undefined)}
        />
      ) : null}
      {phone ? (
        <IconButton
          icon={Phone}
          kind="primary"
          label={`Appeler ${name}`}
          onPress={() => call(phone)}
        />
      ) : null}
    </Card>
  );
}

export function OrderLines({ order }: { order: Order }) {
  return (
    <Card>
      {order.partnerOrders.map((po) => (
        <View key={po.id} style={{ marginBottom: 8 }}>
          <T v="medium" style={{ marginBottom: 4 }}>
            {po.partnerName}
            {po.status === 'rejected' ? ' (part refusée)' : ''}
          </T>
          {order.items
            .filter((i) => po.itemIds.includes(i.id))
            .map((i) => (
              <KeyValue
                key={i.id}
                label={`${i.quantity} × ${i.name}`}
                value={formatMoney(i.unitPrice.amount * i.quantity)}
              />
            ))}
        </View>
      ))}
      {order.parcel ? (
        <View style={{ marginBottom: 8 }}>
          <KeyValue label="Contenu" value={order.parcel.description} />
          <KeyValue label="Enlèvement" value={order.parcel.pickup.line} />
          <KeyValue label="Destinataire" value={order.parcel.receiverName} />
        </View>
      ) : null}
      <Divider />
      <View style={{ height: 6 }} />
      {order.partnerOrders.length > 0 ? (
        <KeyValue label="Sous-total" value={order.subtotal} />
      ) : null}
      <KeyValue label="Livraison" value={order.deliveryFee} />
      <KeyValue
        strong
        label={`${order.paymentStatus === 'success' ? 'Total payé avec' : 'Total,'} ${PAYMENT_METHOD_LABELS[order.paymentMethod].toLowerCase() === 'espèces' ? 'espèces' : PAYMENT_METHOD_LABELS[order.paymentMethod]}`}
        value={order.total}
      />
    </Card>
  );
}

/** Étapes de la livraison, déduites de l'historique réel de la commande. */
export function orderSteps(order: Order) {
  const steps: { title: string; at?: string }[] = [];
  const at = (history: { status: string; at: string }[], status: string) =>
    history.find((h) => h.status === status)?.at;
  const active = order.partnerOrders.filter((po) => !['rejected', 'cancelled'].includes(po.status));
  if (order.paymentMethod !== 'cash')
    steps.push({ title: 'Paiement confirmé', at: at(order.history, 'pending') });
  else steps.push({ title: 'Commande envoyée', at: order.createdAt });
  if (active.length > 0) {
    const answers = active.map(
      (po) => at(po.history, 'accepted') ?? at(po.history, 'ready') ?? at(po.history, 'picked_up'),
    );
    steps.push({
      title:
        active.length > 1
          ? `Acceptée par les ${active.length} commerces`
          : `Acceptée par ${active[0]?.partnerName}`,
      at: answers.every(Boolean) ? answers.sort().pop() : undefined,
    });
    for (const po of active)
      steps.push({ title: `Récupérée chez ${po.partnerName}`, at: at(po.history, 'picked_up') });
  } else if (order.parcel) {
    steps.push({
      title: 'Coursier affecté',
      at: order.delivery ? at(order.delivery.history, 'accepted') : undefined,
    });
    steps.push({
      title: 'Colis récupéré',
      at: order.delivery ? at(order.delivery.history, 'picked_up') : undefined,
    });
  }
  steps.push({ title: 'En route vers vous', at: at(order.history, 'in_transit') });
  steps.push({ title: order.parcel ? 'Livré' : 'Livrée', at: at(order.history, 'delivered') });
  const lastDone = steps.reduce((last, s, i) => (s.at ? i : last), -1);
  const finished = order.status === 'delivered';
  return steps.map((s, i) => ({
    title: s.title,
    right: s.at ? timeOf(s.at) : undefined,
    state:
      i <= lastDone || finished
        ? ('done' as const)
        : i === lastDone + 1
          ? ('current' as const)
          : ('todo' as const),
  }));
}
