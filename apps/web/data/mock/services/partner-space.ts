import {
  ACTIVITIES,
  type KycDocument,
  type Order,
  type Partner,
  type Ride,
  type TermsAcceptance,
} from '@/domain';
import type { PartnerFile, PartnerSpaceService, SalesPoint } from '../../contracts';
import { AppError, conflict, notFound } from '../../errors';
import type { MockDb } from '../db';
import { slugify } from '../seed';
import { newId, nowIso, requireSessionUser, simulateNetwork, type MockRuntime } from '../runtime';
import { requirePartnerId } from './mobility';

const DAY = 86_400_000;

export function partnerFile(db: Readonly<MockDb>, partnerId: string): PartnerFile {
  const partner = db.partners.find((p) => p.id === partnerId);
  if (!partner) throw notFound('Partenaire');
  return {
    partner,
    documents: db.kycDocuments.filter((d) => d.partnerId === partnerId),
    vehicles: db.vehicles.filter((v) => v.partnerId === partnerId),
    acceptances: db.termsAcceptances.filter((a) => a.partnerId === partnerId),
    storefront: db.storefronts.find((s) => s.partnerId === partnerId),
  };
}

export interface Sale {
  at: string;
  amount: number;
}

/** Ventes d'un partenaire, quel que soit son métier (commerce, coursier, conducteur). */
export function partnerSales(db: Readonly<MockDb>, partnerId: string): Sale[] {
  const sales: Sale[] = [];
  for (const order of db.orders) {
    for (const po of order.partnerOrders) {
      if (po.partnerId === partnerId && !['pending', 'rejected', 'cancelled'].includes(po.status)) {
        sales.push({ at: order.createdAt, amount: po.subtotal.amount });
      }
    }
    if (order.delivery?.courierPartnerId === partnerId && order.delivery.status === 'delivered') {
      sales.push({ at: order.createdAt, amount: order.delivery.fee.amount });
    }
  }
  for (const ride of db.rides) {
    if (ride.driverPartnerId === partnerId && ride.status === 'completed') {
      sales.push({ at: ride.createdAt, amount: ride.fare.amount });
    }
  }
  return sales;
}

export function salesSeries(sales: Sale[], days: number, now: number): SalesPoint[] {
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(now - (days - 1 - i) * DAY).toISOString().slice(0, 10);
    const ofDay = sales.filter((s) => s.at.startsWith(date));
    return { date, sales: ofDay.reduce((sum, s) => sum + s.amount, 0), orders: ofDay.length };
  });
}

export function createMockPartnerSpaceService(rt: MockRuntime): PartnerSpaceService {
  const write = async <T>(fn: (db: MockDb, partner: Partner) => T): Promise<T> => {
    await simulateNetwork(rt);
    const id = requirePartnerId(rt);
    return rt.store.mutate((db) => fn(db, partnerFile(db, id).partner));
  };

  return {
    async apply(input) {
      await simulateNetwork(rt);
      const user = requireSessionUser(rt.store.read());
      const meta = ACTIVITIES[input.activity];
      const current = rt.store.read().partners.find((p) => p.id === user.partnerId);
      if (current) throw conflict('Un dossier partenaire existe déjà pour ce compte.');
      const missing = meta.requiredDocuments.filter(
        (type) => !input.documents.some((d) => d.type === type),
      );
      if (missing.length > 0) {
        throw new AppError('validation_error', `Il manque ${missing.length} justificatif(s).`);
      }
      if (input.termsVersionIds.length === 0) {
        throw new AppError('validation_error', 'Acceptez les conditions pour envoyer le dossier.');
      }
      const at = nowIso(rt);
      const id = newId('prt', rt);
      const isPublic = meta.family === 'commerce' || meta.family === 'services';
      const partner: Partner = {
        id,
        userId: user.id,
        displayName: input.displayName.trim(),
        activities: [{ type: input.activity, status: 'submitted' }],
        status: 'submitted',
        cityId: input.cityId,
        districtId: input.districtId,
        address: input.address,
        contactName: input.contactName,
        contactPhone: input.phone,
        openingHours: ([1, 2, 3, 4, 5, 6] as const).map((day) => ({
          day,
          opensAt: '08:00',
          closesAt: '21:00',
        })),
        isAvailable: false,
        isPaused: false,
        ratingCount: 0,
        storefrontSlug: isPublic ? `${slugify(input.displayName)}-${id.slice(-4)}` : undefined,
        statusHistory: [{ status: 'submitted', at }],
        createdAt: at,
      };
      return rt.store.mutate((db) => {
        db.partners.push(partner);
        const owner = db.users.find((u) => u.id === user.id);
        if (owner) owner.partnerId = id;
        for (const d of input.documents) {
          const document: KycDocument = {
            ...d,
            id: newId('kyc', rt),
            partnerId: id,
            status: 'pending',
            uploadedAt: at,
          };
          db.kycDocuments.push(document);
        }
        if (input.vehicle) {
          db.vehicles.push({
            ...input.vehicle,
            id: newId('veh', rt),
            partnerId: id,
            status: 'pending',
          });
        }
        if (partner.storefrontSlug) {
          db.storefronts.push({
            partnerId: id,
            slug: partner.storefrontSlug,
            name: partner.displayName,
            sector: meta.defaultSector ?? 'other',
            cityId: partner.cityId,
            districtId: partner.districtId,
            isPublished: false,
          });
        }
        db.termsAcceptances.push({
          id: newId('tac', rt),
          partnerId: id,
          activityType: input.activity,
          termsVersionIds: input.termsVersionIds,
          acceptedAt: at,
          channel: input.channel,
        });
        return partner;
      });
    },

    async getMyFile() {
      await simulateNetwork(rt);
      return partnerFile(rt.store.read(), requirePartnerId(rt));
    },

    replaceDocument: (type, fileName, previewUrl) =>
      write((db, partner) => {
        const document = db.kycDocuments.find((d) => d.partnerId === partner.id && d.type === type);
        const next: KycDocument = {
          id: document?.id ?? newId('kyc', rt),
          partnerId: partner.id,
          type,
          fileName,
          previewUrl,
          status: 'pending',
          uploadedAt: nowIso(rt),
        };
        if (document) {
          Object.assign(document, next);
          document.rejectionReason = undefined;
        } else db.kycDocuments.push(next);
        const blocked = db.kycDocuments.some(
          (d) => d.partnerId === partner.id && d.status === 'rejected',
        );
        if (partner.status === 'changes_requested' && !blocked) {
          partner.status = 'submitted';
          partner.statusHistory.push({ status: 'submitted', at: nowIso(rt) });
        }
      }),

    updateInfo: (patch) => write((_db, partner) => Object.assign(partner, patch)),

    updateStorefront: (patch) =>
      write((db, partner) => {
        const storefront = db.storefronts.find((s) => s.partnerId === partner.id);
        if (!storefront) throw notFound('Vitrine');
        if (patch.isPublished && partner.status !== 'approved') {
          throw conflict('La vitrine sera publiée après validation de votre dossier.');
        }
        return Object.assign(storefront, patch);
      }),

    saveVehicle: (input) =>
      write((db, partner) => {
        const vehicle = {
          ...input,
          id: newId('veh', rt),
          partnerId: partner.id,
          status: 'pending' as const,
        };
        db.vehicles.push(vehicle);
        return vehicle;
      }),

    async listPromotions() {
      await simulateNetwork(rt);
      const id = requirePartnerId(rt);
      return rt.store.read().promotions.filter((p) => p.partnerId === id);
    },

    savePromotion: (input) =>
      write((db, partner) => {
        if (!input.title.trim() || input.productIds.length === 0) {
          throw new AppError('validation_error', 'Indiquez un titre et au moins un produit.');
        }
        const promotion = { ...input, id: newId('pro', rt), partnerId: partner.id };
        db.promotions.unshift(promotion);
        for (const p of db.products) if (input.productIds.includes(p.id)) p.isFeatured = true;
        return promotion;
      }),

    endPromotion: (id) =>
      write((db, partner) => {
        const promotion = db.promotions.find((p) => p.id === id && p.partnerId === partner.id);
        if (!promotion) throw notFound('Promotion');
        promotion.endsAt = nowIso(rt);
      }),

    async stats(days) {
      await simulateNetwork(rt);
      const id = requirePartnerId(rt);
      const db = rt.store.read();
      const series = salesSeries(partnerSales(db, id), days, rt.now());
      return {
        series,
        sales: series.reduce((s, d) => s + d.sales, 0),
        orders: series.reduce((s, d) => s + d.orders, 0),
        rating: db.partners.find((p) => p.id === id)?.ratingAverage ?? null,
      };
    },

    async statement(month) {
      await simulateNetwork(rt);
      const id = requirePartnerId(rt);
      const db = rt.store.read();
      const { partner } = partnerFile(db, id);
      const inMonth = (o: Order | Ride) => o.createdAt.startsWith(month);
      const initials = partner.displayName
        .split(/\s+/)
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 3);
      return {
        reference: `REL-${initials}-${month}`,
        month,
        partnerName: partner.displayName,
        sales: partnerSales(db, id)
          .filter((s) => s.at.startsWith(month))
          .reduce((sum, s) => sum + s.amount, 0),
        orders: db.orders.filter(
          (o) =>
            inMonth(o) &&
            (o.partnerOrders.some((po) => po.partnerId === id && po.status === 'picked_up') ||
              (o.delivery?.courierPartnerId === id && o.status === 'delivered')),
        ),
        rides: db.rides.filter(
          (r) => inMonth(r) && r.driverPartnerId === id && r.status === 'completed',
        ),
      };
    },

    async listTerms(activity) {
      await simulateNetwork(rt);
      const section = ACTIVITIES[activity].termsSection;
      return rt.store
        .read()
        .termsVersions.filter(
          (t) => t.isCurrent && (t.scope === 'common' || t.id === `terms_${section}`),
        );
    },

    acceptTerms: (channel) =>
      write((db, partner) => {
        const activity = partner.activities[0]?.type;
        if (!activity) throw conflict("Aucune activité n'est inscrite sur ce compte.");
        const section = ACTIVITIES[activity].termsSection;
        const acceptance: TermsAcceptance = {
          id: newId('tac', rt),
          partnerId: partner.id,
          activityType: activity,
          termsVersionIds: db.termsVersions
            .filter((t) => t.isCurrent && (t.scope === 'common' || t.id === `terms_${section}`))
            .map((t) => t.id),
          acceptedAt: nowIso(rt),
          channel,
        };
        db.termsAcceptances.push(acceptance);
        return acceptance;
      }),
  };
}
