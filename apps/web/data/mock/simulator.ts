import type { MockDb } from './db';
import {
  courierAccept,
  courierComplete,
  courierPickup,
  partnerAccept,
  partnerMarkReady,
  partnerStartPreparation,
} from './order-actions';
import { lastEventAt } from './order-logic';
import { collectPlatformActions } from './platform-simulator';
import type { MockRuntime } from './runtime';

/**
 * SIMULATION : joue les acteurs absents pendant une démonstration
 * (partenaires qui acceptent, coursiers qui livrent).
 *
 * Les échéances sont calculées depuis les horodatages enregistrés, pas depuis des
 * minuteries : après une fermeture de l'application, l'état reprend où il en était.
 * Un partenaire ou un coursier connecté sur l'appareil n'est jamais piloté par le simulateur.
 * A retirer domaine par domaine quand l'API Django sera branchée.
 */
export class Simulator {
  private timer: ReturnType<typeof setInterval> | null = null;
  private running = false;

  constructor(private readonly rt: MockRuntime) {}

  start(intervalMs = 1000): void {
    if (this.timer || !this.rt.config.simulator.enabled) return;
    this.timer = setInterval(() => {
      void this.tick();
    }, intervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  /** Applique toutes les actions arrivées à échéance. Retourne leur nombre. */
  async tick(): Promise<number> {
    if (this.running || !this.rt.config.simulator.enabled) return 0;
    this.running = true;
    try {
      const db = this.rt.store.read() as MockDb;
      const due = [...collectDueActions(db, this.rt), ...collectPlatformActions(db, this.rt)];
      if (due.length === 0) return 0;
      let applied = 0;
      await this.rt.store.mutate((db) => {
        for (const action of due) {
          try {
            action(db);
            applied += 1;
          } catch {
            // L'état a changé entre-temps (action manuelle) : l'action est ignorée.
          }
        }
      });
      return applied;
    } finally {
      this.running = false;
    }
  }
}

type DueAction = (db: MockDb) => void;

export function collectDueActions(db: MockDb, rt: MockRuntime): DueAction[] {
  const { actAsPartners, actAsCouriers, delays } = rt.config.simulator;
  const now = rt.now();
  const sessionPartnerId = db.users.find((u) => u.id === db.sessionUserId)?.partnerId;
  const actions: DueAction[] = [];
  const elapsed = (since: number | null, ms: number) => since !== null && now - since >= ms;

  for (const order of db.orders) {
    if (order.status === 'payment_pending' || order.status === 'cancelled') continue;

    if (actAsPartners) {
      for (const po of order.partnerOrders) {
        if (po.partnerId === sessionPartnerId) continue;
        const since = lastEventAt(po.history, po.status);
        if (po.status === 'pending' && elapsed(since, delays.partnerAcceptMs)) {
          const lead = Math.max(
            10,
            ...po.itemIds.map((id) => {
              const item = order.items.find((i) => i.id === id);
              return db.products.find((p) => p.id === item?.productId)?.leadTimeMinutes ?? 10;
            }),
          );
          actions.push((d) => partnerAccept(d, rt, po.id, lead));
        } else if (po.status === 'accepted' && elapsed(since, delays.preparationStartMs)) {
          actions.push((d) => partnerStartPreparation(d, rt, po.id));
        } else if (po.status === 'preparing' && elapsed(since, delays.preparationMs)) {
          actions.push((d) => partnerMarkReady(d, rt, po.id));
        }
      }
    }

    const delivery = order.delivery;
    if (!actAsCouriers || !delivery) continue;
    if (delivery.courierPartnerId && delivery.courierPartnerId === sessionPartnerId) continue;
    const since = lastEventAt(delivery.history, delivery.status);

    // Le coursier connecté a le temps de répondre avant qu'un autre prenne la mission.
    const sessionIsCourier = db.partners.some(
      (p) =>
        p.id === sessionPartnerId &&
        p.isAvailable &&
        p.cityId === order.cityId &&
        p.activities.some((a) => a.type === 'courier'),
    );
    const assignMs = delays.courierAssignMs * (sessionIsCourier ? 15 : 1);
    if (delivery.status === 'pending' && elapsed(since, assignMs)) {
      const courier = db.partners.find(
        (p) =>
          p.cityId === order.cityId &&
          p.status === 'approved' &&
          p.isAvailable &&
          p.id !== sessionPartnerId &&
          p.activities.some((a) => a.type === 'courier'),
      );
      if (courier) actions.push((d) => courierAccept(d, rt, delivery.id, courier.id));
    } else if (delivery.status === 'accepted') {
      const allReady = delivery.stops.every((s) => {
        if (!s.partnerOrderId) return true;
        return order.partnerOrders.find((po) => po.id === s.partnerOrderId)?.status === 'ready';
      });
      const readySince = Math.max(
        since ?? 0,
        ...delivery.stops.map((s) => {
          const po = order.partnerOrders.find((p) => p.id === s.partnerOrderId);
          return po ? (lastEventAt(po.history, 'ready') ?? 0) : 0;
        }),
      );
      if (allReady && elapsed(readySince, delays.pickupMs)) {
        actions.push((d) => courierPickup(d, rt, delivery.id));
      }
    } else if (delivery.status === 'in_transit' && elapsed(since, delays.deliveryMs)) {
      actions.push((d) => courierComplete(d, rt, delivery.id, order.deliveryPin ?? ''));
    }
  }
  return actions;
}
