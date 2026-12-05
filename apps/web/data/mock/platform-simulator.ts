import { ACTIVITIES, money, type RideVehicleKind } from '@/domain';
import type { MockDb } from './db';
import { notify, notifyPartnersOfNewOrder } from './order-actions';
import { lastEventAt } from './order-logic';
import {
  assignDriver,
  estimateFares,
  findRide,
  moveRide,
  NEXT_RIDE_STATUS,
  VEHICLE_ACTIVITY,
} from './ride-actions';
import { newId, newReference, nowIso, type MockRuntime } from './runtime';
import { DEMO_OTP } from './seed';
import { buildDemoOrder, DEMO_CLIENTS } from './seed/platform';
import { applyPartnerDecision } from './services/admin';

type DueAction = (db: MockDb) => void;

/** Nouvelle demande envoyée au partenaire connecté, au plus une à la fois. */
const DEMAND_INTERVAL_MS = 45_000;

/** SIMULATION : courses, messages, dossiers et demandes entrantes. */
export function collectPlatformActions(db: MockDb, rt: MockRuntime): DueAction[] {
  const { actAsCouriers, actAsClients, actAsAdmin, delays } = rt.config.simulator;
  const now = rt.now();
  const session = db.users.find((u) => u.id === db.sessionUserId);
  const actions: DueAction[] = [];
  const elapsed = (since: number | null, ms: number) => since !== null && now - since >= ms;

  if (actAsCouriers) {
    for (const ride of db.rides) {
      const since = lastEventAt(ride.history, ride.status);
      if (ride.status === 'requested' && ride.clientId === session?.id) {
        if (!elapsed(since, delays.rideStepMs)) continue;
        const driver = db.partners.find(
          (p) =>
            p.cityId === ride.cityId &&
            p.isAvailable &&
            p.activities.some((a) => a.type === VEHICLE_ACTIVITY[ride.vehicleKind]),
        );
        if (driver) actions.push((d) => assignDriver(d, rt, ride.id, driver.id));
        else if (elapsed(since, delays.rideStepMs * 2)) {
          actions.push((d) => moveRide(d, rt, findRide(d, ride.id), 'no_driver'));
        }
      } else if (ride.driverPartnerId && ride.driverPartnerId !== session?.partnerId) {
        const next = NEXT_RIDE_STATUS[ride.status];
        if (next && elapsed(since, delays.rideStepMs)) {
          actions.push((d) => moveRide(d, rt, findRide(d, ride.id), next));
        }
      }
    }
  }

  if (actAsClients && session) {
    for (const c of db.conversations) {
      if (!c.participantIds.includes(session.id)) continue;
      const last = db.messages.filter((m) => m.conversationId === c.id).pop();
      if (!last || last.senderId !== session.id) continue;
      if (!elapsed(Date.parse(last.sentAt), 4000)) continue;
      const senderId = c.participantIds.find((p) => p !== session.id);
      if (!senderId) continue;
      actions.push((d) => {
        d.messages.push({
          id: newId('msg', rt),
          conversationId: c.id,
          senderId,
          body: 'Bien reçu, merci. (réponse simulée)',
          sentAt: nowIso(rt),
        });
      });
    }
    const demand = nextDemand(db, rt, session.partnerId);
    if (demand) actions.push(demand);
    for (const b of db.bookings) {
      const since = Date.parse(b.createdAt);
      if (b.status !== 'requested' || b.clientId !== session.id) continue;
      if (!elapsed(since, delays.partnerAcceptMs)) continue;
      actions.push((d) => {
        const booking = d.bookings.find((x) => x.id === b.id);
        if (!booking) return;
        booking.status = 'confirmed';
        booking.history.push({ status: 'confirmed', at: nowIso(rt) });
        notify(d, rt, booking.clientId, {
          kind: 'booking',
          title: 'Rendez-vous confirmé',
          body: `${booking.serviceName}, ${booking.partnerName}`,
        });
      });
    }
  }

  if (actAsAdmin && session?.partnerId) {
    const partner = db.partners.find((p) => p.id === session.partnerId);
    const since = partner ? lastEventAt(partner.statusHistory, partner.status) : null;
    if (partner?.status === 'submitted' && elapsed(since, delays.partnerAcceptMs)) {
      actions.push((d) => applyPartnerDecision(d, rt, partner.id, 'under_review'));
    } else if (partner?.status === 'under_review' && elapsed(since, delays.reviewMs)) {
      actions.push((d) => applyPartnerDecision(d, rt, partner.id, 'approved'));
    }
  }
  return actions;
}

function nextDemand(db: MockDb, rt: MockRuntime, partnerId?: string): DueAction | null {
  const partner = db.partners.find((p) => p.id === partnerId);
  if (!partner || partner.status !== 'approved' || !partner.isAvailable || partner.isPaused) {
    return null;
  }
  const activity = partner.activities[0]?.type;
  const client = DEMO_CLIENTS.find((c) => c.city === partner.cityId);
  if (!activity || !client) return null;
  const now = rt.now();
  const recent = (at: string) => now - Date.parse(at) < DEMAND_INTERVAL_MS;
  const person = {
    id: client.id,
    firstName: client.name[0],
    lastName: client.name[1],
    phone: client.phone,
  };

  if (ACTIVITIES[activity].family === 'transport') {
    const kind = (Object.keys(VEHICLE_ACTIVITY) as RideVehicleKind[]).find(
      (k) => VEHICLE_ACTIVITY[k] === activity,
    );
    const busy = db.rides.some(
      (r) =>
        (r.status === 'requested' && r.vehicleKind === kind) ||
        (r.driverPartnerId === partner.id && (NEXT_RIDE_STATUS[r.status] || recent(r.createdAt))),
    );
    if (!kind || busy) return null;
    const pickup = { line: 'Avenue de la Justice 45', cityId: partner.cityId };
    const destination = { line: 'Marché central', cityId: partner.cityId };
    const price = estimateFares(pickup, destination).find((e) => e.vehicleKind === kind)?.price;
    return (d) => {
      d.rides.unshift({
        id: newId('rid', rt),
        reference: newReference('KT', rt),
        clientId: person.id,
        clientName: `${person.firstName} ${person.lastName}`,
        clientPhone: person.phone,
        cityId: partner.cityId,
        vehicleKind: kind,
        pickup,
        destination,
        fare: price ?? money(0),
        status: 'requested',
        paymentMethod: 'cash',
        paymentStatus: 'pending',
        history: [{ status: 'requested', at: nowIso(rt) }],
        createdAt: nowIso(rt),
      });
      notify(d, rt, partner.userId, {
        kind: 'ride',
        title: 'Nouvelle course',
        body: `${pickup.line} vers ${destination.line}`,
      });
    };
  }

  const isCourier = activity === 'courier';
  const shopId = isCourier
    ? db.partners.find(
        (p) =>
          p.cityId === partner.cityId &&
          p.status === 'approved' &&
          db.products.some((x) => x.partnerId === p.id && x.status === 'available') &&
          !p.activities.some((a) => ACTIVITIES[a.type].ordersComingSoon),
      )?.id
    : partner.id;
  const shop = db.partners.find((p) => p.id === shopId);
  const products = db.products
    .filter((p) => p.partnerId === shopId && p.status === 'available')
    .slice(0, 2);
  if (!shop || products.length === 0) return null;
  const busy = db.orders.some((o) => {
    if (isCourier) {
      const d = o.delivery;
      if (!d || o.cityId !== partner.cityId) return false;
      const mine = d.courierPartnerId === partner.id;
      return d.status === 'pending' || (mine && (d.status !== 'delivered' || recent(o.createdAt)));
    }
    const po = o.partnerOrders.find((x) => x.partnerId === partner.id);
    return po !== undefined && (po.status === 'pending' || recent(o.createdAt));
  });
  if (busy) return null;
  return (d) => {
    const order = buildDemoOrder({
      id: newId('ord', rt),
      reference: newReference('KB', rt),
      at: now,
      client: person,
      partner: shop,
      products,
      quantity: 2,
      stage: isCourier ? 'ready' : 'pending',
      pin: DEMO_OTP,
    });
    d.orders.unshift(order);
    if (isCourier) {
      notify(d, rt, partner.userId, {
        kind: 'order',
        title: 'Nouvelle mission',
        body: `${order.reference} : ${shop.displayName}`,
      });
    } else notifyPartnersOfNewOrder(d, rt, order);
  };
}
