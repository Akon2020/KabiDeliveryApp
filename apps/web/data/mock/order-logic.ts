import {
  addMoney,
  money,
  type Delivery,
  type DeliveryStatus,
  type Money,
  type Order,
  type OrderStatus,
  type PartnerOrder,
  type PartnerOrderStatus,
} from '@/domain';
import { newId, nowIso, type MockRuntime } from './runtime';

/**
 * Règles de calcul SIMULÉES. Elles appartiendront au serveur Django.
 * Montants de démonstration, sans valeur contractuelle.
 */
export const DEMO_PRICING = {
  baseDeliveryFee: 2000,
  reducedDeliveryFee: 1500,
  reducedFeeThreshold: 15000,
  extraPickupFee: 1000,
  parcelFee: 2500,
} as const;

/** Frais de livraison ajustés au nombre de points d'enlèvement (TASK-202). */
export function demoDeliveryFee(subtotal: Money, pickupCount: number): Money {
  if (pickupCount <= 0) return money(0);
  const base =
    subtotal.amount > DEMO_PRICING.reducedFeeThreshold
      ? DEMO_PRICING.reducedDeliveryFee
      : DEMO_PRICING.baseDeliveryFee;
  return money(base + DEMO_PRICING.extraPickupFee * (pickupCount - 1));
}

export function generatePin(rt: MockRuntime): string {
  return String(1000 + Math.floor(rt.random() * 9000));
}

const INACTIVE_PARTNER_STATUSES: PartnerOrderStatus[] = ['rejected', 'cancelled'];

export function activePartnerOrders(order: Order): PartnerOrder[] {
  return order.partnerOrders.filter((po) => !INACTIVE_PARTNER_STATUSES.includes(po.status));
}

/**
 * Décision du 2026-12-05 : un partenaire accepte ou refuse sa part en entier,
 * jamais article par article. Dans un panier multi-vendeurs, si un partenaire
 * refuse, sa part est retirée et les montants sont recalculés (proposition à valider).
 */
export function recomputeTotals(order: Order): void {
  if (order.kind === 'parcel') return;
  const active = activePartnerOrders(order);
  const subtotal = addMoney(...active.map((po) => po.subtotal), money(0));
  order.subtotal = subtotal;
  order.deliveryFee = demoDeliveryFee(subtotal, active.length);
  order.total = addMoney(subtotal, order.deliveryFee);
  if (order.delivery) order.delivery.fee = order.deliveryFee;
}

/** Statut global déduit des sous-commandes et de la livraison. */
export function deriveOrderStatus(order: Order): OrderStatus {
  if (order.status === 'cancelled' || order.status === 'payment_pending') return order.status;
  const delivery = order.delivery;
  if (delivery?.status === 'delivered') return 'delivered';
  if (delivery?.status === 'in_transit' || delivery?.status === 'picked_up') return 'in_transit';
  if (order.kind === 'parcel') {
    if (delivery?.status === 'accepted') return 'confirmed';
    return 'pending';
  }
  const active = activePartnerOrders(order);
  if (active.length === 0) return 'rejected';
  if (active.some((po) => po.status === 'pending')) return 'pending';
  if (active.every((po) => po.status === 'ready' || po.status === 'picked_up'))
    return 'pickup_ready';
  if (active.some((po) => po.status === 'preparing' || po.status === 'ready')) return 'preparing';
  return 'confirmed';
}

export function setOrderStatus(order: Order, status: OrderStatus, rt: MockRuntime, note?: string) {
  if (order.status === status) return;
  order.status = status;
  order.history.push({ status, at: nowIso(rt), note });
}

export function refreshOrder(order: Order, rt: MockRuntime): void {
  recomputeTotals(order);
  ensureDelivery(order, rt);
  setOrderStatus(order, deriveOrderStatus(order), rt);
  order.updatedAt = nowIso(rt);
}

export function setPartnerOrderStatus(
  po: PartnerOrder,
  status: PartnerOrderStatus,
  rt: MockRuntime,
  note?: string,
) {
  po.status = status;
  po.history.push({ status, at: nowIso(rt), note });
}

export function setDeliveryStatus(delivery: Delivery, status: DeliveryStatus, rt: MockRuntime) {
  delivery.status = status;
  delivery.history.push({ status, at: nowIso(rt) });
}

/**
 * Une livraison est ouverte aux coursiers dès que tous les partenaires ont répondu
 * et qu'au moins un a accepté. Pour un colis, dès que le paiement est réglé.
 */
export function ensureDelivery(order: Order, rt: MockRuntime): void {
  if (order.delivery || order.status === 'cancelled' || order.status === 'payment_pending') return;
  if (order.kind === 'products') {
    const active = activePartnerOrders(order);
    if (active.length === 0 || active.some((po) => po.status === 'pending')) return;
  }
  const stops =
    order.kind === 'parcel' && order.parcel
      ? [{ address: order.parcel.pickup }]
      : activePartnerOrders(order).map((po) => ({
          partnerOrderId: po.id,
          address: po.pickupAddress,
        }));
  order.delivery = {
    id: newId('dlv', rt),
    orderId: order.id,
    stops,
    dropoff: order.deliveryAddress,
    status: 'pending',
    fee: order.deliveryFee,
    history: [{ status: 'pending', at: nowIso(rt) }],
  };
}

export function lastEventAt<S extends string>(history: { status: S; at: string }[], status: S) {
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const event = history[i];
    if (event && event.status === status) return Date.parse(event.at);
  }
  return null;
}
