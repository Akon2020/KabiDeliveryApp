'use client';

import { KeyRound, Store } from 'lucide-react';
import { Card, Divider, KeyValue } from '@/components/ui';
import { formatMoney, PARTNER_ORDER_STATUS, type Order, type StatusEvent } from '@/domain';
import { timeOf } from '@/lib/format';

const at = <S extends string>(history: StatusEvent<S>[], status: S) =>
  history.find((h) => h.status === status)?.at;

/** Étapes de suivi d'une commande, identiques à l'application mobile. */
export function orderSteps(order: Order) {
  const steps: { label: string; at?: string }[] = [];
  const active = order.partnerOrders.filter((po) => !['rejected', 'cancelled'].includes(po.status));
  if (order.paymentMethod !== 'cash')
    steps.push({ label: 'Paiement confirmé', at: at(order.history, 'pending') });
  else steps.push({ label: 'Commande envoyée', at: order.createdAt });
  if (active.length > 0) {
    const answers = active.map(
      (po) => at(po.history, 'accepted') ?? at(po.history, 'ready') ?? at(po.history, 'picked_up'),
    );
    steps.push({
      label:
        active.length > 1
          ? `Acceptée par les ${active.length} commerces`
          : `Acceptée par ${active[0]?.partnerName}`,
      at: answers.every(Boolean) ? answers.sort().pop() : undefined,
    });
    for (const po of active)
      steps.push({ label: `Récupérée chez ${po.partnerName}`, at: at(po.history, 'picked_up') });
  } else if (order.parcel) {
    steps.push({
      label: 'Coursier affecté',
      at: order.delivery ? at(order.delivery.history, 'accepted') : undefined,
    });
    steps.push({
      label: 'Colis récupéré',
      at: order.delivery ? at(order.delivery.history, 'picked_up') : undefined,
    });
  }
  steps.push({ label: 'En route vers vous', at: at(order.history, 'in_transit') });
  steps.push({ label: order.parcel ? 'Livré' : 'Livrée', at: at(order.history, 'delivered') });
  const lastDone = steps.reduce((last, s, i) => (s.at ? i : last), -1);
  const finished = order.status === 'delivered';
  return steps.map((s, i) => ({
    label: s.label,
    at: s.at ? timeOf(s.at) : undefined,
    done: i <= lastDone || finished,
    current: !finished && i === lastDone + 1,
  }));
}

export function OrderLines({ order }: { order: Order }) {
  return (
    <Card title={order.parcel ? 'Colis' : 'Articles'}>
      {order.parcel ? (
        <>
          <KeyValue label="Contenu" value={order.parcel.description} />
          {order.parcel.weightKg ? (
            <KeyValue label="Poids" value={`${order.parcel.weightKg} kg`} />
          ) : null}
          <KeyValue label="Enlèvement" value={order.parcel.pickup.line} />
          <KeyValue label="Destinataire" value={order.parcel.receiverName} />
        </>
      ) : (
        order.partnerOrders.map((po) => (
          <div key={po.id} className="mb-3">
            <p className="mb-1 flex flex-wrap items-center gap-2 text-sm font-medium">
              <Store className="size-4 text-link" aria-hidden />
              {po.partnerName}
              <span className="text-xs text-text-secondary">
                {PARTNER_ORDER_STATUS[po.status].label}
              </span>
            </p>
            {order.items
              .filter((i) => po.itemIds.includes(i.id))
              .map((i) => (
                <KeyValue
                  key={i.id}
                  label={`${i.quantity} x ${i.name}`}
                  value={formatMoney(i.unitPrice.amount * i.quantity)}
                />
              ))}
            {po.rejectionReason ? (
              <p className="text-xs text-danger">Refusée : {po.rejectionReason}</p>
            ) : null}
          </div>
        ))
      )}
      <Divider />
      <KeyValue label="Sous-total" value={order.subtotal} />
      <KeyValue label="Livraison" value={order.deliveryFee} />
      <KeyValue strong label="Total" value={order.total} />
      <KeyValue label="Livraison à" value={order.deliveryAddress.line} />
      {order.notes ? <KeyValue label="Instructions" value={order.notes} /> : null}
    </Card>
  );
}

export function PinCard({ pin }: { pin?: string }) {
  if (!pin) return null;
  return (
    <div className="flex items-center gap-4 rounded-2xl bg-navy p-5 text-white">
      <KeyRound className="size-6 shrink-0" aria-hidden />
      <div className="flex-1">
        <p className="text-sm text-white/80">Code de remise, à donner au coursier à la réception</p>
        <p
          className="mt-1 text-3xl font-bold tracking-[0.4em]"
          aria-label={`Code ${pin.split('').join(' ')}`}
        >
          {pin}
        </p>
      </div>
    </div>
  );
}
