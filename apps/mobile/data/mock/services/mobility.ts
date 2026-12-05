import { money, type Booking, type Ride } from '@/domain';
import type { BookingsService, RidesService } from '../../contracts';
import { AppError, conflict, forbidden, notFound } from '../../errors';
import { notify, partnerUserId } from '../order-actions';
import {
  assignDriver,
  estimateFares,
  findRide,
  moveRide,
  NEXT_RIDE_STATUS,
  VEHICLE_ACTIVITY,
} from '../ride-actions';
import {
  newId,
  newReference,
  nowIso,
  requireSessionUser,
  simulateNetwork,
  type MockRuntime,
} from '../runtime';

export function requirePartnerId(rt: MockRuntime): string {
  const { partnerId } = requireSessionUser(rt.store.read());
  if (!partnerId) throw forbidden('Cette action est réservée aux partenaires.');
  return partnerId;
}

export function createMockRidesService(rt: MockRuntime): RidesService {
  return {
    async estimate(pickup, destination) {
      await simulateNetwork(rt);
      return estimateFares(pickup, destination);
    },
    async create(input) {
      await simulateNetwork(rt);
      const user = requireSessionUser(rt.store.read());
      if (!input.pickup.line.trim() || !input.destination.line.trim()) {
        throw new AppError('validation_error', "Indiquez le départ et l'arrivée.");
      }
      const estimate = estimateFares(input.pickup, input.destination).find(
        (e) => e.vehicleKind === input.vehicleKind,
      );
      if (!estimate) throw notFound('Véhicule');
      const ride: Ride = {
        ...input,
        id: newId('rid', rt),
        reference: newReference('KT', rt),
        clientId: user.id,
        clientName: `${user.firstName} ${user.lastName}`,
        clientPhone: user.phone ?? '',
        cityId: input.pickup.cityId,
        fare: estimate.price,
        status: 'requested',
        paymentStatus: 'pending',
        history: [{ status: 'requested', at: nowIso(rt) }],
        createdAt: nowIso(rt),
      };
      return rt.store.mutate((db) => {
        db.rides.unshift(ride);
        return ride;
      });
    },
    async listMine() {
      await simulateNetwork(rt);
      const { id } = requireSessionUser(rt.store.read());
      return rt.store.read().rides.filter((r) => r.clientId === id);
    },
    async get(id) {
      await simulateNetwork(rt);
      const db = rt.store.read();
      const user = requireSessionUser(db);
      const ride = db.rides.find((r) => r.id === id);
      if (!ride) throw notFound('Course');
      const isDriver = user.partnerId !== undefined && ride.driverPartnerId === user.partnerId;
      const isOpenRequest = user.partnerId !== undefined && ride.status === 'requested';
      if (ride.clientId !== user.id && !isDriver && !isOpenRequest && user.role !== 'admin') {
        throw forbidden();
      }
      return ride;
    },
    async cancel(id) {
      await simulateNetwork(rt);
      const { id: userId } = requireSessionUser(rt.store.read());
      return rt.store.mutate((db) => {
        const ride = findRide(db, id);
        if (ride.clientId !== userId) throw forbidden();
        moveRide(db, rt, ride, 'cancelled');
        notify(db, rt, partnerUserId(db, ride.driverPartnerId), {
          kind: 'ride',
          title: 'Course annulée par le client',
          body: `${ride.reference} : ${ride.pickup.line}`,
        });
        return ride;
      });
    },
    async listRequests() {
      await simulateNetwork(rt);
      const partnerId = requirePartnerId(rt);
      const db = rt.store.read();
      const partner = db.partners.find((p) => p.id === partnerId);
      if (!partner?.isAvailable) return [];
      return db.rides.filter(
        (r) =>
          r.status === 'requested' &&
          r.cityId === partner.cityId &&
          partner.activities.some((a) => a.type === VEHICLE_ACTIVITY[r.vehicleKind]),
      );
    },
    async listForDriver() {
      await simulateNetwork(rt);
      const partnerId = requirePartnerId(rt);
      return rt.store.read().rides.filter((r) => r.driverPartnerId === partnerId);
    },
    async accept(id) {
      await simulateNetwork(rt);
      const partnerId = requirePartnerId(rt);
      return rt.store.mutate((db) => assignDriver(db, rt, id, partnerId));
    },
    async advance(id) {
      await simulateNetwork(rt);
      const partnerId = requirePartnerId(rt);
      return rt.store.mutate((db) => {
        const ride = findRide(db, id);
        if (ride.driverPartnerId !== partnerId) throw forbidden();
        const next = NEXT_RIDE_STATUS[ride.status];
        if (!next) throw conflict('Cette course est déjà terminée.');
        moveRide(db, rt, ride, next);
        return ride;
      });
    },
  };
}

const SLOTS = ['08:00', '10:00', '13:00', '15:00', '17:00', '19:00'];

export function createMockBookingsService(rt: MockRuntime): BookingsService {
  return {
    async listOfferings(partnerId) {
      await simulateNetwork(rt);
      return rt.store.read().offerings.filter((o) => o.partnerId === partnerId && o.isActive);
    },
    async listSlots(partnerId, day) {
      await simulateNetwork(rt);
      const taken = rt.store
        .read()
        .bookings.filter((b) => b.partnerId === partnerId && b.status !== 'cancelled')
        .map((b) => Date.parse(b.startsAt));
      return SLOTS.map((time) => {
        const at = new Date(`${day}T${time}:00`).getTime();
        return { time, available: at > rt.now() && !taken.includes(at) };
      });
    },
    async create(input) {
      await simulateNetwork(rt);
      const user = requireSessionUser(rt.store.read());
      return rt.store.mutate((db) => {
        const offering = db.offerings.find((o) => o.id === input.offeringId);
        const partner = db.partners.find((p) => p.id === offering?.partnerId);
        if (!offering || !partner) throw notFound('Prestation');
        const taken = db.bookings.some(
          (b) =>
            b.partnerId === partner.id && b.startsAt === input.startsAt && b.status !== 'cancelled',
        );
        if (taken) throw conflict("Ce créneau vient d'être réservé. Choisissez-en un autre.");
        const booking: Booking = {
          id: newId('bkg', rt),
          clientId: user.id,
          clientName: `${user.firstName} ${user.lastName}`,
          partnerId: partner.id,
          partnerName: partner.displayName,
          serviceOfferingId: offering.id,
          serviceName: offering.name,
          startsAt: input.startsAt,
          status: 'requested',
          notes: input.notes,
          history: [{ status: 'requested', at: nowIso(rt) }],
          createdAt: nowIso(rt),
        };
        db.bookings.unshift(booking);
        notify(db, rt, partner.userId, {
          kind: 'booking',
          title: 'Nouvelle réservation',
          body: `${booking.clientName} : ${offering.name}`,
        });
        return booking;
      });
    },
    async requestQuote(input) {
      await simulateNetwork(rt);
      const user = requireSessionUser(rt.store.read());
      if (input.description.trim().length < 10) {
        throw new AppError('validation_error', 'Décrivez votre besoin en quelques mots.');
      }
      return rt.store.mutate((db) => {
        const partner = db.partners.find((p) => p.id === input.partnerId);
        if (!partner) throw notFound('Prestataire');
        const quote = {
          id: newId('qte', rt),
          clientId: user.id,
          clientName: `${user.firstName} ${user.lastName}`,
          partnerId: partner.id,
          partnerName: partner.displayName,
          serviceOfferingId: input.offeringId,
          description: input.description.trim(),
          status: 'requested' as const,
          createdAt: nowIso(rt),
        };
        db.quotes.unshift(quote);
        notify(db, rt, partner.userId, {
          kind: 'booking',
          title: 'Demande de devis',
          body: quote.description,
        });
        return quote;
      });
    },
    async listMine() {
      await simulateNetwork(rt);
      const { id } = requireSessionUser(rt.store.read());
      return rt.store.read().bookings.filter((b) => b.clientId === id);
    },
    async listMyQuotes() {
      await simulateNetwork(rt);
      const { id } = requireSessionUser(rt.store.read());
      return rt.store.read().quotes.filter((q) => q.clientId === id);
    },
    async listForPartner() {
      await simulateNetwork(rt);
      const partnerId = requirePartnerId(rt);
      const db = rt.store.read();
      return {
        bookings: db.bookings.filter((b) => b.partnerId === partnerId),
        quotes: db.quotes.filter((q) => q.partnerId === partnerId),
      };
    },
    async setStatus(id, status) {
      await simulateNetwork(rt);
      const user = requireSessionUser(rt.store.read());
      return rt.store.mutate((db) => {
        const booking = db.bookings.find((b) => b.id === id);
        if (!booking) throw notFound('Réservation');
        const isClient = booking.clientId === user.id;
        if (!(isClient && status === 'cancelled') && booking.partnerId !== user.partnerId) {
          throw forbidden();
        }
        booking.status = status;
        booking.history.push({ status, at: nowIso(rt) });
        notify(db, rt, isClient ? partnerUserId(db, booking.partnerId) : booking.clientId, {
          kind: 'booking',
          title: status === 'confirmed' ? 'Rendez-vous confirmé' : 'Rendez-vous mis à jour',
          body: `${booking.serviceName}, ${booking.partnerName}`,
        });
        return booking;
      });
    },
    async answerQuote(id, price, message) {
      await simulateNetwork(rt);
      const partnerId = requirePartnerId(rt);
      if (!(price > 0)) throw new AppError('validation_error', 'Indiquez un montant valide.');
      return rt.store.mutate((db) => {
        const quote = db.quotes.find((q) => q.id === id && q.partnerId === partnerId);
        if (!quote) throw notFound('Devis');
        quote.status = 'answered';
        quote.answer = {
          price: money(price),
          message,
          validUntil: new Date(rt.now() + 7 * 86_400_000).toISOString(),
        };
        notify(db, rt, quote.clientId, {
          kind: 'booking',
          title: 'Devis reçu',
          body: `${quote.partnerName} a répondu à votre demande.`,
        });
        return quote;
      });
    },
  };
}
