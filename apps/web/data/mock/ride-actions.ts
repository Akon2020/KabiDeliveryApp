import {
  canTransition,
  money,
  RIDE_TRANSITIONS,
  VEHICLE_KIND_LABELS,
  type AddressSnapshot,
  type FareEstimate,
  type PartnerActivityType,
  type Ride,
  type RideStatus,
  type RideVehicleKind,
} from '@/domain';
import { conflict, notFound } from '../errors';
import type { MockDb } from './db';
import { notify } from './order-actions';
import { nowIso, type MockRuntime } from './runtime';

/** Tarifs SIMULÉS, sans valeur contractuelle. Le serveur fixera les tarifs réels. */
export const DEMO_FARES: Record<RideVehicleKind, { base: number; perKm: number; eta: number }> = {
  moto: { base: 1400, perKm: 500, eta: 2 },
  car: { base: 2700, perKm: 1500, eta: 5 },
  tricycle: { base: 1640, perKm: 800, eta: 8 },
  minibus: { base: 12000, perKm: 3000, eta: 25 },
};

export const VEHICLE_ACTIVITY: Record<RideVehicleKind, PartnerActivityType> = {
  moto: 'moto',
  car: 'taxi',
  tricycle: 'tricycle',
  minibus: 'bus_operator',
};

/** Distance fictive et stable, déduite des deux adresses. */
export function demoDistanceKm(a: AddressSnapshot, b: AddressSnapshot): number {
  const text = `${a.line}|${b.line}`.toLowerCase();
  let hash = 7;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 9973;
  return Math.round((2 + (hash % 70) / 10) * 10) / 10;
}

export function estimateFares(a: AddressSnapshot, b: AddressSnapshot): FareEstimate[] {
  const distanceKm = demoDistanceKm(a, b);
  return (Object.keys(DEMO_FARES) as RideVehicleKind[]).map((vehicleKind) => {
    const fare = DEMO_FARES[vehicleKind];
    return {
      vehicleKind,
      distanceKm,
      durationMinutes: Math.round(distanceKm * 3.3),
      price: money(Math.round((fare.base + fare.perKm * distanceKm) / 500) * 500),
      isEstimate: true,
    };
  });
}

export function findRide(db: MockDb, id: string): Ride {
  const ride = db.rides.find((r) => r.id === id);
  if (!ride) throw notFound('Course');
  return ride;
}

export function moveRide(db: MockDb, rt: MockRuntime, ride: Ride, to: RideStatus) {
  if (!canTransition(RIDE_TRANSITIONS, ride.status, to)) {
    throw conflict('Cette course a déjà changé de statut.');
  }
  ride.status = to;
  ride.history.push({ status: to, at: nowIso(rt) });
  if (to === 'completed') {
    ride.paymentStatus = 'success';
    db.payments.unshift({
      id: `pay_${ride.id}`,
      payable: { kind: 'ride', id: ride.id },
      userId: ride.clientId,
      method: ride.paymentMethod,
      amount: ride.fare,
      status: 'success',
      createdAt: nowIso(rt),
      completedAt: nowIso(rt),
    });
  }
  const texts: Partial<Record<RideStatus, [string, string]>> = {
    driver_assigned: ['Conducteur trouvé', `${ride.driverName ?? ''} arrive au point de départ.`],
    completed: ['Vous êtes arrivé', `Course ${ride.reference} terminée. Notez votre conducteur.`],
    no_driver: ['Aucun conducteur disponible', 'Réessayez dans quelques minutes.'],
  };
  const text = texts[to];
  if (text) {
    notify(db, rt, ride.clientId, {
      kind: 'ride',
      title: text[0],
      body: text[1],
      link: `/rides/${ride.id}`,
    });
  }
}

export function assignDriver(db: MockDb, rt: MockRuntime, rideId: string, partnerId: string) {
  const ride = findRide(db, rideId);
  const driver = db.partners.find((p) => p.id === partnerId);
  if (!driver) throw notFound('Conducteur');
  const vehicle = db.vehicles.find((v) => v.partnerId === partnerId);
  const kind = VEHICLE_KIND_LABELS[ride.vehicleKind].label;
  ride.driverPartnerId = driver.id;
  ride.driverName = driver.displayName;
  ride.driverPhone = driver.contactPhone;
  ride.etaMinutes = DEMO_FARES[ride.vehicleKind].eta;
  ride.vehicleLabel = vehicle
    ? `${kind} ${vehicle.make} ${vehicle.color.toLowerCase()}, ${vehicle.plate}`
    : kind;
  moveRide(db, rt, ride, 'driver_assigned');
  return ride;
}

export const NEXT_RIDE_STATUS: Partial<Record<RideStatus, RideStatus>> = {
  driver_assigned: 'driver_arriving',
  driver_arriving: 'in_progress',
  in_progress: 'completed',
};
