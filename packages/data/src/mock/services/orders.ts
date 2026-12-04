import {
  ACTIVE_ORDER_STATUSES,
  addMoney,
  can,
  CLIENT_CANCELLABLE_ORDER_STATUSES,
  money,
  multiplyMoney,
  type Delivery,
  type Order,
  type OrderItem,
  type PartnerOrder,
  type User,
} from '@kabi/core';
import type { CartLine, OrdersService } from '../../contracts';
import { AppError, forbidden } from '../../errors';
import type { MockDb } from '../db';
import {
  assertOrderable,
  clientCancel,
  courierAccept,
  courierComplete,
  courierPickup,
  findDelivery,
  findOrder,
  findPartnerOrder,
  notifyPartnersOfNewOrder,
  partnerAccept,
  partnerMarkReady,
  partnerReject,
  partnerStartPreparation,
} from '../order-actions';
import { DEMO_PRICING, demoDeliveryFee, generatePin, refreshOrder } from '../order-logic';
import {
  idempotentHit,
  newId,
  newReference,
  nowIso,
  paginate,
  requireSessionUser,
  simulateNetwork,
  type MockRuntime,
} from '../runtime';

function fullName(user: User) {
  return `${user.firstName} ${user.lastName}`.trim();
}

function estimateLines(db: Readonly<MockDb>, lines: CartLine[]) {
  if (lines.length === 0) throw new AppError('validation_error', 'Votre panier est vide.');
  const partnerIds = new Set<string>();
  let subtotal = money(0);
  for (const line of lines) {
    const product = db.products.find((p) => p.id === line.productId);
    if (!product) throw new AppError('not_found', 'Un produit du panier est introuvable.');
    partnerIds.add(product.partnerId);
    subtotal = addMoney(subtotal, multiplyMoney(product.price, line.quantity));
  }
  const deliveryFee = demoDeliveryFee(subtotal, partnerIds.size);
  return {
    subtotal,
    deliveryFee,
    total: addMoney(subtotal, deliveryFee),
    pickupCount: partnerIds.size,
    isEstimate: true,
  };
}

/** Le partenaire connecté, ou un administrateur autorisé, peut agir sur la demande. */
function assertActsForPartner(db: Readonly<MockDb>, partnerId: string | undefined) {
  const user = requireSessionUser(db);
  if (user.partnerId && user.partnerId === partnerId) return;
  if (can(user, 'admin.operations.manage')) return;
  throw forbidden();
}

export function createMockOrdersService(rt: MockRuntime): OrdersService {
  const reuse = (key: string | undefined) => {
    const id = idempotentHit(rt.store.read(), key, 'order');
    return id ? findOrder(rt.store.read() as MockDb, id) : null;
  };

  return {
    async estimate(lines) {
      await simulateNetwork(rt);
      return estimateLines(rt.store.read(), lines);
    },

    async create(input, options = {}) {
      await simulateNetwork(rt);
      const existing = reuse(options.idempotencyKey);
      if (existing) return existing;
      const client = requireSessionUser(rt.store.read());
      if (client.role !== 'client') throw forbidden('Seul un compte client peut commander.');

      return rt.store.mutate((db) => {
        const items: OrderItem[] = [];
        const byPartner = new Map<string, OrderItem[]>();
        for (const line of input.lines) {
          if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
            throw new AppError('validation_error', 'Quantité invalide.');
          }
          const { product, partner } = assertOrderable(db, line.productId, line.quantity);
          if (partner.cityId !== input.deliveryAddress.cityId) {
            throw new AppError(
              'validation_error',
              'Tous les articles doivent provenir de commerces de la ville de livraison.',
            );
          }
          const item: OrderItem = {
            id: newId('itm', rt),
            partnerId: partner.id,
            productId: product.id,
            variantId: line.variantId,
            name: product.name,
            unitPrice: product.price,
            quantity: line.quantity,
            imageUrl: product.imageUrl,
          };
          items.push(item);
          byPartner.set(partner.id, [...(byPartner.get(partner.id) ?? []), item]);
        }

        const partnerOrders: PartnerOrder[] = [...byPartner.entries()].map(([partnerId, its]) => {
          const partner = db.partners.find((p) => p.id === partnerId);
          return {
            id: newId('po', rt),
            partnerId,
            partnerName: partner?.displayName ?? '',
            itemIds: its.map((i) => i.id),
            subtotal: addMoney(...its.map((i) => multiplyMoney(i.unitPrice, i.quantity))),
            status: 'pending',
            pickupAddress: {
              line: partner?.address ?? '',
              cityId: partner?.cityId ?? input.deliveryAddress.cityId,
              districtId: partner?.districtId,
              coordinates: partner?.coordinates,
            },
            history: [{ status: 'pending', at: nowIso(rt) }],
          };
        });

        const totals = estimateLines(db, input.lines);
        const paidLater = input.paymentMethod === 'cash';
        const status = paidLater ? 'pending' : 'payment_pending';
        const order: Order = {
          id: newId('ord', rt),
          reference: newReference('KB', rt),
          kind: 'products',
          clientId: client.id,
          clientName: fullName(client),
          clientPhone: client.phone ?? '',
          cityId: input.deliveryAddress.cityId,
          items,
          partnerOrders,
          subtotal: totals.subtotal,
          deliveryFee: totals.deliveryFee,
          total: totals.total,
          status,
          deliveryAddress: input.deliveryAddress,
          notes: input.notes,
          paymentMethod: input.paymentMethod,
          paymentStatus: 'pending',
          deliveryPin: generatePin(rt),
          history: [{ status, at: nowIso(rt) }],
          channel: input.channel,
          createdAt: nowIso(rt),
          updatedAt: nowIso(rt),
        };
        db.orders.unshift(order);
        if (status === 'pending') notifyPartnersOfNewOrder(db, rt, order);
        if (options.idempotencyKey)
          db.idempotency[options.idempotencyKey] = { kind: 'order', id: order.id };
        return order;
      });
    },

    async createParcel(input, options = {}) {
      await simulateNetwork(rt);
      const existing = reuse(options.idempotencyKey);
      if (existing) return existing;
      const client = requireSessionUser(rt.store.read());
      if (client.role !== 'client') throw forbidden('Seul un compte client peut envoyer un colis.');
      if (input.parcel.pickup.cityId !== input.dropoff.cityId) {
        throw new AppError(
          'validation_error',
          'Les envois entre villes ne sont pas encore proposés.',
        );
      }

      return rt.store.mutate((db) => {
        const paidLater = input.paymentMethod === 'cash';
        const status = paidLater ? 'pending' : 'payment_pending';
        const fee = money(DEMO_PRICING.parcelFee);
        const order: Order = {
          id: newId('ord', rt),
          reference: newReference('KC', rt),
          kind: 'parcel',
          clientId: client.id,
          clientName: fullName(client),
          clientPhone: client.phone ?? '',
          cityId: input.dropoff.cityId,
          items: [],
          partnerOrders: [],
          parcel: {
            ...input.parcel,
            senderName: fullName(client),
            senderPhone: client.phone ?? '',
          },
          subtotal: money(0),
          deliveryFee: fee,
          total: fee,
          status,
          deliveryAddress: input.dropoff,
          notes: input.notes,
          paymentMethod: input.paymentMethod,
          paymentStatus: 'pending',
          deliveryPin: generatePin(rt),
          history: [{ status, at: nowIso(rt) }],
          channel: input.channel,
          createdAt: nowIso(rt),
          updatedAt: nowIso(rt),
        };
        refreshOrder(order, rt);
        db.orders.unshift(order);
        if (options.idempotencyKey)
          db.idempotency[options.idempotencyKey] = { kind: 'order', id: order.id };
        return order;
      });
    },

    async listMine(query = {}) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const user = requireSessionUser(db);
      const items = db.orders
        .filter((o) => o.clientId === user.id)
        .filter((o) => {
          if (!query.status) return true;
          if (query.status === 'active') return ACTIVE_ORDER_STATUSES.includes(o.status);
          if (query.status === 'past') return !ACTIVE_ORDER_STATUSES.includes(o.status);
          return o.status === query.status;
        });
      return paginate(items, query);
    },

    async get(id) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const user = requireSessionUser(db);
      const order = findOrder(db as MockDb, id);
      const isOwner = order.clientId === user.id;
      const isPartner = order.partnerOrders.some((po) => po.partnerId === user.partnerId);
      const isCourier = order.delivery?.courierPartnerId === user.partnerId && !!user.partnerId;
      if (!isOwner && !isPartner && !isCourier && !can(user, 'admin.operations.view'))
        throw forbidden();
      if (!isOwner) return { ...order, deliveryPin: undefined };
      return order;
    },

    async cancel(id) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const user = requireSessionUser(db);
      const order = findOrder(db as MockDb, id);
      if (order.clientId !== user.id && !can(user, 'admin.operations.manage')) throw forbidden();
      if (!CLIENT_CANCELLABLE_ORDER_STATUSES.includes(order.status)) {
        throw new AppError(
          'conflict',
          'Cette commande est déjà en préparation et ne peut plus être annulée.',
        );
      }
      return rt.store.mutate((draft) => clientCancel(draft, rt, findOrder(draft, id)));
    },

    async listForPartner(partnerId, query = {}) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      assertActsForPartner(db, partnerId);
      const items = db.orders
        .filter((o) => o.status !== 'payment_pending')
        .filter((o) =>
          o.partnerOrders.some((po) => {
            if (po.partnerId !== partnerId) return false;
            if (!query.status) return true;
            if (query.status === 'open')
              return ['pending', 'accepted', 'preparing', 'ready'].includes(po.status);
            return po.status === query.status;
          }),
        )
        .map((o) => ({ ...o, deliveryPin: undefined }));
      return paginate(items, query);
    },

    async acceptPartnerOrder(partnerOrderId, input) {
      await simulateNetwork(rt);
      const { po } = findPartnerOrder(rt.store.read() as MockDb, partnerOrderId);
      assertActsForPartner(rt.store.read(), po.partnerId);
      if (!Number.isInteger(input.readyInMinutes) || input.readyInMinutes <= 0) {
        throw new AppError(
          'validation_error',
          'Indiquez dans combien de minutes la commande sera prête.',
        );
      }
      return rt.store.mutate((db) => partnerAccept(db, rt, partnerOrderId, input.readyInMinutes));
    },

    async rejectPartnerOrder(partnerOrderId, reason) {
      await simulateNetwork(rt);
      const { po } = findPartnerOrder(rt.store.read() as MockDb, partnerOrderId);
      assertActsForPartner(rt.store.read(), po.partnerId);
      return rt.store.mutate((db) => partnerReject(db, rt, partnerOrderId, reason));
    },

    async startPreparation(partnerOrderId) {
      await simulateNetwork(rt);
      const { po } = findPartnerOrder(rt.store.read() as MockDb, partnerOrderId);
      assertActsForPartner(rt.store.read(), po.partnerId);
      return rt.store.mutate((db) => partnerStartPreparation(db, rt, partnerOrderId));
    },

    async markReady(partnerOrderId) {
      await simulateNetwork(rt);
      const { po } = findPartnerOrder(rt.store.read() as MockDb, partnerOrderId);
      assertActsForPartner(rt.store.read(), po.partnerId);
      return rt.store.mutate((db) => partnerMarkReady(db, rt, partnerOrderId));
    },

    async listAvailableDeliveries(cityId) {
      await simulateNetwork(rt);
      return rt.store
        .read()
        .orders.filter((o) => o.cityId === cityId && o.delivery?.status === 'pending')
        .map((o) => o.delivery)
        .filter((d): d is Delivery => d !== undefined);
    },

    async listCourierDeliveries(courierPartnerId) {
      await simulateNetwork(rt);
      assertActsForPartner(rt.store.read(), courierPartnerId);
      return rt.store
        .read()
        .orders.map((o) => o.delivery)
        .filter((d): d is Delivery => d !== undefined && d.courierPartnerId === courierPartnerId);
    },

    async acceptDelivery(deliveryId, courierPartnerId) {
      await simulateNetwork(rt);
      assertActsForPartner(rt.store.read(), courierPartnerId);
      return rt.store.mutate((db) => courierAccept(db, rt, deliveryId, courierPartnerId));
    },

    async confirmPickup(deliveryId) {
      await simulateNetwork(rt);
      const { delivery } = findDelivery(rt.store.read() as MockDb, deliveryId);
      assertActsForPartner(rt.store.read(), delivery.courierPartnerId);
      return rt.store.mutate((db) => courierPickup(db, rt, deliveryId));
    },

    async completeDelivery(deliveryId, input) {
      await simulateNetwork(rt);
      const { delivery } = findDelivery(rt.store.read() as MockDb, deliveryId);
      assertActsForPartner(rt.store.read(), delivery.courierPartnerId);
      return rt.store.mutate((db) =>
        courierComplete(db, rt, deliveryId, input.pin, input.proofPhotoUrl),
      );
    },
  };
}
