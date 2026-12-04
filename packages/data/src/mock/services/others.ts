import { can, type Payment } from '@kabi/core';
import type { NotificationsService, PartnersService, PaymentsService } from '../../contracts';
import { AppError, forbidden, notFound } from '../../errors';
import type { MockDb } from '../db';
import { findOrder, markOrderPaid } from '../order-actions';
import {
  idempotentHit,
  newId,
  normalizeText,
  nowIso,
  paginate,
  requireSessionUser,
  simulateNetwork,
  type MockRuntime,
} from '../runtime';

/**
 * Un numéro se terminant par 0000 simule un refus de l'opérateur, pour démontrer
 * le parcours d'échec de manière prévisible.
 */
export const DEMO_FAILING_PHONE_SUFFIX = '0000';

export function createMockPaymentsService(rt: MockRuntime): PaymentsService {
  return {
    async payOrder(orderId, input, options = {}) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const hit = idempotentHit(db, options.idempotencyKey, 'payment');
      if (hit) {
        const existing = db.payments.find((p) => p.id === hit);
        if (existing) return existing;
      }
      const user = requireSessionUser(db);
      const order = findOrder(db as MockDb, orderId);
      if (order.clientId !== user.id) throw forbidden();
      if (order.paymentMethod === 'cash') {
        throw new AppError(
          'validation_error',
          'Cette commande est payée en espèces à la livraison.',
        );
      }
      if (order.status !== 'payment_pending') {
        throw new AppError('conflict', "Cette commande n'attend pas de paiement.");
      }
      const phone = input.phoneNumber ?? user.phone;
      if (!phone) throw new AppError('validation_error', 'Indiquez le numéro mobile money.');

      // Attente simulée de la confirmation de l'opérateur.
      if (rt.config.latency.max > 0) await new Promise((r) => setTimeout(r, 2000));

      const failed = phone.replace(/\D/g, '').endsWith(DEMO_FAILING_PHONE_SUFFIX);
      const payment: Payment = {
        id: newId('pay', rt),
        payable: { kind: 'order', id: orderId },
        userId: user.id,
        method: order.paymentMethod,
        phoneNumber: phone,
        amount: order.total,
        status: failed ? 'failed' : 'success',
        transactionRef: failed ? undefined : `DEMO-TXN-${rt.now().toString().slice(-8)}`,
        failureReason: failed
          ? "Transaction refusée par l'opérateur. Vérifiez votre solde et réessayez."
          : undefined,
        createdAt: nowIso(rt),
        completedAt: nowIso(rt),
      };

      return rt.store.mutate((draft) => {
        const target = findOrder(draft, orderId);
        if (failed) {
          target.paymentStatus = 'failed';
          draft.payments.unshift(payment);
        } else {
          markOrderPaid(draft, rt, target, payment);
        }
        if (options.idempotencyKey) {
          draft.idempotency[options.idempotencyKey] = { kind: 'payment', id: payment.id };
        }
        return payment;
      });
    },

    async get(id) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const user = requireSessionUser(db);
      const payment = db.payments.find((p) => p.id === id);
      if (!payment) throw notFound('Paiement');
      if (payment.userId !== user.id && !can(user, 'admin.finance.view')) throw forbidden();
      return payment;
    },

    async listMine(query = {}) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const user = requireSessionUser(db);
      return paginate(
        db.payments.filter((p) => p.userId === user.id),
        query,
      );
    },
  };
}

export function createMockPartnersService(rt: MockRuntime): PartnersService {
  const assertSelfOrAdmin = (partnerId: string) => {
    const user = requireSessionUser(rt.store.read());
    if (user.partnerId === partnerId || can(user, 'admin.partners.suspend')) return;
    throw forbidden();
  };

  const update = async (id: string, apply: (p: MockDb['partners'][number]) => void) => {
    await simulateNetwork(rt);
    assertSelfOrAdmin(id);
    return rt.store.mutate((db) => {
      const partner = db.partners.find((p) => p.id === id);
      if (!partner) throw notFound('Partenaire');
      apply(partner);
      return partner;
    });
  };

  return {
    async get(id) {
      await simulateNetwork(rt);
      const partner = rt.store.read().partners.find((p) => p.id === id);
      if (!partner) throw notFound('Partenaire');
      return partner;
    },

    async list(query = {}) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      if (!can(requireSessionUser(db), 'admin.partners.view')) throw forbidden();
      const search = query.search ? normalizeText(query.search) : null;
      return paginate(
        db.partners
          .filter((p) => !query.status || p.status === query.status)
          .filter((p) => !query.cityId || p.cityId === query.cityId)
          .filter(
            (p) => !search || normalizeText(`${p.displayName} ${p.contactName}`).includes(search),
          ),
        query,
      );
    },

    setAvailability(id, isAvailable) {
      return update(id, (p) => {
        if (p.status !== 'approved') {
          throw new AppError(
            'conflict',
            'Votre compte doit être actif pour recevoir des demandes.',
          );
        }
        p.isAvailable = isAvailable;
      });
    },

    setPaused(id, isPaused) {
      return update(id, (p) => {
        p.isPaused = isPaused;
      });
    },
  };
}

export function createMockNotificationsService(rt: MockRuntime): NotificationsService {
  return {
    async listMine(query = {}) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const user = requireSessionUser(db);
      return paginate(
        db.notifications.filter((n) => n.userId === user.id),
        query,
      );
    },

    async markRead(id) {
      await simulateNetwork(rt);
      const user = requireSessionUser(rt.store.read());
      await rt.store.mutate((db) => {
        const n = db.notifications.find((x) => x.id === id && x.userId === user.id);
        if (n && !n.readAt) n.readAt = nowIso(rt);
      });
    },

    async markAllRead() {
      await simulateNetwork(rt);
      const user = requireSessionUser(rt.store.read());
      await rt.store.mutate((db) => {
        for (const n of db.notifications) {
          if (n.userId === user.id && !n.readAt) n.readAt = nowIso(rt);
        }
      });
    },
  };
}
