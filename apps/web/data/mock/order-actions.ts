import {
  ACTIVITIES,
  canTransition,
  DELIVERY_TRANSITIONS,
  PARTNER_ORDER_TRANSITIONS,
  type AppNotification,
  type Delivery,
  type DeliveryStatus,
  type Order,
  type PartnerOrder,
  type PartnerOrderStatus,
  type Payment,
} from '@/domain';
import { AppError, conflict, notFound } from '../errors';
import type { MockDb } from './db';
import {
  refreshOrder,
  setDeliveryStatus,
  setOrderStatus,
  setPartnerOrderStatus,
} from './order-logic';
import { newId, nowIso, type MockRuntime } from './runtime';

/**
 * Actions métier sur une base en cours de modification (à appeler dans store.mutate).
 * Partagées par les services mock et par le simulateur. Elles reproduisent ce que
 * fera le serveur Django.
 */

export function findOrder(db: MockDb, orderId: string): Order {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw notFound('Commande');
  return order;
}

export function findPartnerOrder(db: MockDb, partnerOrderId: string) {
  for (const order of db.orders) {
    const po = order.partnerOrders.find((p) => p.id === partnerOrderId);
    if (po) return { order, po };
  }
  throw notFound('Demande');
}

export function findDelivery(db: MockDb, deliveryId: string): { order: Order; delivery: Delivery } {
  const order = db.orders.find((o) => o.delivery?.id === deliveryId);
  if (!order || !order.delivery) throw notFound('Livraison');
  return { order, delivery: order.delivery };
}

export function notify(
  db: MockDb,
  rt: MockRuntime,
  userId: string | undefined,
  input: Omit<AppNotification, 'id' | 'userId' | 'createdAt'>,
) {
  if (!userId) return;
  db.notifications.unshift({ id: newId('ntf', rt), userId, createdAt: nowIso(rt), ...input });
}

export const partnerUserId = (db: MockDb, partnerId: string | undefined) =>
  db.partners.find((p) => p.id === partnerId)?.userId;

function movePartnerOrder(
  po: PartnerOrder,
  to: PartnerOrderStatus,
  rt: MockRuntime,
  note?: string,
) {
  if (!canTransition(PARTNER_ORDER_TRANSITIONS, po.status, to)) {
    throw conflict('Cette demande a déjà changé de statut. Actualisez la page.');
  }
  setPartnerOrderStatus(po, to, rt, note);
}

function moveDelivery(delivery: Delivery, to: DeliveryStatus, rt: MockRuntime) {
  if (!canTransition(DELIVERY_TRANSITIONS, delivery.status, to)) {
    throw conflict('Cette livraison a déjà changé de statut. Actualisez la page.');
  }
  setDeliveryStatus(delivery, to, rt);
}

/** Vérifie que chaque produit est commandable, et retourne le partenaire concerné. */
export function assertOrderable(db: MockDb, productId: string, quantity: number) {
  const product = db.products.find((p) => p.id === productId);
  if (!product) throw notFound('Produit');
  const partner = db.partners.find((p) => p.id === product.partnerId);
  if (!partner || partner.status !== 'approved') {
    throw new AppError('validation_error', `${product.name} n'est plus disponible.`);
  }
  if (partner.activities.some((a) => ACTIVITIES[a.type].ordersComingSoon)) {
    throw new AppError(
      'validation_error',
      `La commande auprès de ${partner.displayName} sera bientôt disponible.`,
    );
  }
  if (partner.isPaused) {
    throw new AppError(
      'validation_error',
      `${partner.displayName} ne prend pas de nouvelles commandes pour le moment.`,
    );
  }
  if (product.status !== 'available') {
    throw new AppError('validation_error', `${product.name} n'est plus disponible.`);
  }
  if (!product.madeToOrder && quantity > product.stock) {
    throw conflict(`Stock insuffisant pour ${product.name} (${product.stock} disponible).`);
  }
  return { product, partner };
}

export function markOrderPaid(db: MockDb, rt: MockRuntime, order: Order, payment: Payment) {
  order.paymentStatus = 'success';
  if (order.status === 'payment_pending') {
    // Le paiement est confirmé : la commande part chez les partenaires.
    order.status = 'pending';
    order.history.push({ status: 'pending', at: nowIso(rt), note: 'Paiement confirmé' });
    notifyPartnersOfNewOrder(db, rt, order);
  }
  refreshOrder(order, rt);
  db.payments.unshift(payment);
}

export function notifyPartnersOfNewOrder(db: MockDb, rt: MockRuntime, order: Order) {
  for (const po of order.partnerOrders) {
    notify(db, rt, partnerUserId(db, po.partnerId), {
      kind: 'order',
      title: 'Nouvelle demande',
      body: `Commande ${order.reference} : ${po.itemIds.length} article(s) à confirmer.`,
      link: `/partner/orders/${order.id}`,
    });
  }
}

export function partnerAccept(
  db: MockDb,
  rt: MockRuntime,
  partnerOrderId: string,
  readyInMinutes: number,
) {
  const { order, po } = findPartnerOrder(db, partnerOrderId);
  if (order.status === 'payment_pending' || order.status === 'cancelled') {
    throw conflict('Cette commande ne peut pas être acceptée.');
  }
  // Le stock affiché tient compte des commandes acceptées (Conditions, gestion du stock).
  for (const itemId of po.itemIds) {
    const item = order.items.find((i) => i.id === itemId);
    const product = db.products.find((p) => p.id === item?.productId);
    if (!item || !product || product.madeToOrder) continue;
    if (product.stock < item.quantity) {
      throw conflict(
        `Stock insuffisant pour ${product.name}. Refusez la demande ou ajustez le stock.`,
      );
    }
  }
  for (const itemId of po.itemIds) {
    const item = order.items.find((i) => i.id === itemId);
    const product = db.products.find((p) => p.id === item?.productId);
    if (!item || !product || product.madeToOrder) continue;
    product.stock -= item.quantity;
    if (product.stock === 0 && product.status === 'available') product.status = 'out_of_stock';
  }
  movePartnerOrder(po, 'accepted', rt);
  po.readyAt = new Date(rt.now() + readyInMinutes * 60_000).toISOString();
  refreshOrder(order, rt);
  notify(db, rt, order.clientId, {
    kind: 'order',
    title: 'Commande acceptée',
    body: `${po.partnerName} a accepté votre commande ${order.reference}.`,
    link: `/orders/${order.id}`,
  });
  return order;
}

export function partnerReject(db: MockDb, rt: MockRuntime, partnerOrderId: string, reason: string) {
  const { order, po } = findPartnerOrder(db, partnerOrderId);
  if (!reason.trim()) throw new AppError('validation_error', 'Indiquez le motif du refus.');
  movePartnerOrder(po, 'rejected', rt, reason);
  po.rejectionReason = reason;
  refreshOrder(order, rt);
  if (order.status === 'rejected' && order.paymentStatus === 'success') {
    order.paymentStatus = 'refunded';
  }
  notify(db, rt, order.clientId, {
    kind: 'order',
    title:
      order.status === 'rejected' ? 'Commande refusée' : 'Une partie de la commande est refusée',
    body:
      order.status === 'rejected'
        ? `${po.partnerName} ne peut pas honorer votre commande ${order.reference}.`
        : `${po.partnerName} a refusé ses articles. Le montant a été recalculé.`,
    link: `/orders/${order.id}`,
  });
  return order;
}

export function partnerStartPreparation(db: MockDb, rt: MockRuntime, partnerOrderId: string) {
  const { order, po } = findPartnerOrder(db, partnerOrderId);
  movePartnerOrder(po, 'preparing', rt);
  refreshOrder(order, rt);
  return order;
}

export function partnerMarkReady(db: MockDb, rt: MockRuntime, partnerOrderId: string) {
  const { order, po } = findPartnerOrder(db, partnerOrderId);
  movePartnerOrder(po, 'ready', rt);
  refreshOrder(order, rt);
  notify(db, rt, partnerUserId(db, order.delivery?.courierPartnerId), {
    kind: 'order',
    title: 'Commande prête',
    body: `${po.partnerName} : la commande ${order.reference} est prête au retrait.`,
  });
  return order;
}

export function courierAccept(db: MockDb, rt: MockRuntime, deliveryId: string, courierId: string) {
  const { order, delivery } = findDelivery(db, deliveryId);
  const courier = db.partners.find((p) => p.id === courierId);
  if (!courier || !courier.activities.some((a) => a.type === 'courier')) {
    throw notFound('Coursier');
  }
  moveDelivery(delivery, 'accepted', rt);
  delivery.courierPartnerId = courier.id;
  delivery.courierName = courier.displayName;
  delivery.courierPhone = courier.contactPhone;
  refreshOrder(order, rt);
  notify(db, rt, order.clientId, {
    kind: 'order',
    title: 'Coursier en route',
    body: `${courier.displayName} prend en charge votre commande ${order.reference}.`,
    link: `/orders/${order.id}`,
  });
  return order;
}

export function courierPickup(db: MockDb, rt: MockRuntime, deliveryId: string) {
  const { order, delivery } = findDelivery(db, deliveryId);
  const notReady = delivery.stops
    .map((s) => order.partnerOrders.find((po) => po.id === s.partnerOrderId))
    .filter((po) => po && po.status !== 'ready');
  if (notReady.length > 0) {
    throw conflict("Tous les commerces n'ont pas encore préparé la commande.");
  }
  moveDelivery(delivery, 'picked_up', rt);
  for (const stop of delivery.stops) {
    stop.pickedUpAt = nowIso(rt);
    const po = order.partnerOrders.find((p) => p.id === stop.partnerOrderId);
    if (po) setPartnerOrderStatus(po, 'picked_up', rt);
  }
  moveDelivery(delivery, 'in_transit', rt);
  refreshOrder(order, rt);
  notify(db, rt, order.clientId, {
    kind: 'order',
    title: 'Commande en livraison',
    body: `Votre commande ${order.reference} est en route. Préparez votre code PIN.`,
    link: `/orders/${order.id}`,
  });
  return order;
}

export function courierComplete(
  db: MockDb,
  rt: MockRuntime,
  deliveryId: string,
  pin: string,
  proofPhotoUrl?: string,
) {
  const { order, delivery } = findDelivery(db, deliveryId);
  if (order.deliveryPin && pin.trim() !== order.deliveryPin) {
    throw new AppError('validation_error', 'Code PIN incorrect.', {
      fieldErrors: { pin: ['Code PIN incorrect.'] },
    });
  }
  moveDelivery(delivery, 'delivered', rt);
  delivery.proofPhotoUrl = proofPhotoUrl;
  if (order.paymentMethod === 'cash' && order.paymentStatus !== 'success') {
    order.paymentStatus = 'success';
    db.payments.unshift({
      id: newId('pay', rt),
      payable: { kind: 'order', id: order.id },
      userId: order.clientId,
      method: 'cash',
      amount: order.total,
      status: 'success',
      createdAt: nowIso(rt),
      completedAt: nowIso(rt),
    });
  }
  refreshOrder(order, rt);
  notify(db, rt, order.clientId, {
    kind: 'order',
    title: 'Commande livrée',
    body: `Votre commande ${order.reference} a été livrée. Vous pouvez donner votre avis.`,
    link: `/orders/${order.id}`,
  });
  return order;
}

export function clientCancel(db: MockDb, rt: MockRuntime, order: Order) {
  for (const po of order.partnerOrders) {
    if (po.status === 'accepted') {
      // Remise en stock des articles réservés.
      for (const itemId of po.itemIds) {
        const item = order.items.find((i) => i.id === itemId);
        const product = db.products.find((p) => p.id === item?.productId);
        if (item && product && !product.madeToOrder) {
          product.stock += item.quantity;
          if (product.status === 'out_of_stock') product.status = 'available';
        }
      }
    }
    if (po.status === 'pending' || po.status === 'accepted') {
      setPartnerOrderStatus(po, 'cancelled', rt, 'Annulée par le client');
      notify(db, rt, partnerUserId(db, po.partnerId), {
        kind: 'order',
        title: 'Commande annulée',
        body: `Le client a annulé la commande ${order.reference}.`,
      });
    }
  }
  order.delivery = undefined;
  if (order.paymentStatus === 'success') order.paymentStatus = 'refunded';
  if (order.paymentStatus === 'pending') order.paymentStatus = 'cancelled';
  setOrderStatus(order, 'cancelled', rt, 'Annulée par le client');
  order.updatedAt = nowIso(rt);
  return order;
}
