import { ACTIVE_ORDER_STATUSES, can, CITIES, type Permission, type User } from '@/domain';
import type { AdminService } from '../../contracts';
import { AppError, conflict, forbidden, notFound } from '../../errors';
import type { MockDb } from '../db';
import { clientCancel, courierAccept, findOrder, notify } from '../order-actions';
import { newId, nowIso, requireSessionUser, simulateNetwork, type MockRuntime } from '../runtime';
import { partnerFile, salesSeries } from './partner-space';

/** Décisions d'administration sur un dossier partenaire (partagées avec le simulateur). */
export function applyPartnerDecision(
  db: MockDb,
  rt: MockRuntime,
  partnerId: string,
  status: MockDb['partners'][number]['status'],
  reason?: string,
) {
  const { partner } = partnerFile(db, partnerId);
  partner.status = status;
  partner.statusHistory.push({ status, at: nowIso(rt), note: reason });
  for (const a of partner.activities) a.status = status;
  partner.isAvailable = status === 'approved' && partner.isAvailable;
  const storefront = db.storefronts.find((s) => s.partnerId === partnerId);
  if (storefront) storefront.isPublished = status === 'approved';
  if (status === 'approved') {
    for (const d of db.kycDocuments) {
      if (d.partnerId === partnerId && d.status === 'pending') d.status = 'accepted';
    }
    for (const v of db.vehicles) if (v.partnerId === partnerId) v.status = 'approved';
  }
  const titles: Partial<Record<typeof status, string>> = {
    under_review: 'Vérification en cours',
    approved: 'Compte partenaire activé',
    changes_requested: 'Corrections demandées',
    rejected: 'Dossier refusé',
    suspended: 'Compte suspendu',
  };
  notify(db, rt, partner.userId, {
    kind: 'partner_account',
    title: titles[status] ?? 'Dossier mis à jour',
    body: reason || 'Consultez votre dossier partenaire.',
  });
  return partner;
}

export function createMockAdminService(rt: MockRuntime): AdminService {
  const guard = (permission: Permission): User => {
    const user = requireSessionUser(rt.store.read());
    if (!can(user, permission)) throw forbidden();
    return user;
  };
  const read = async <T>(permission: Permission, fn: (db: Readonly<MockDb>) => T): Promise<T> => {
    await simulateNetwork(rt);
    guard(permission);
    return fn(rt.store.read());
  };
  /** Toute écriture d'administration laisse une trace dans le journal d'audit. */
  const write = async <T>(
    permission: Permission,
    action: string,
    target: { kind: string; id: string },
    fn: (db: MockDb) => T,
  ): Promise<T> => {
    await simulateNetwork(rt);
    const user = guard(permission);
    return rt.store.mutate((db) => {
      const result = fn(db);
      db.auditLogs.unshift({
        id: newId('aud', rt),
        actorId: user.id,
        actorName: `${user.firstName} ${user.lastName}`,
        action,
        target,
        createdAt: nowIso(rt),
      });
      return result;
    });
  };
  const find = <T extends { id: string }>(items: T[], id: string, what: string): T => {
    const item = items.find((x) => x.id === id);
    if (!item) throw notFound(what);
    return item;
  };

  return {
    overview: (cityId) =>
      read('admin.dashboard', (db) => {
        const inCity = (x: { cityId?: string }) => !cityId || x.cityId === cityId;
        const orders = db.orders.filter(inCity);
        const valid = orders.filter((o) => !['cancelled', 'rejected'].includes(o.status));
        const sales = valid.map((o) => ({ at: o.createdAt, amount: o.total.amount }));
        const partners = db.partners.filter(inCity);
        return {
          orders: valid.length,
          sales: sales.reduce((s, x) => s + x.amount, 0),
          activeOrders: orders.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status)).length,
          activeRides: db.rides.filter(
            (r) => inCity(r) && !['completed', 'cancelled', 'no_driver'].includes(r.status),
          ).length,
          pendingFiles: partners.filter((p) => ['submitted', 'under_review'].includes(p.status))
            .length,
          openComplaints: db.complaints.filter((c) => ['open', 'in_progress'].includes(c.status))
            .length,
          availableCouriers: partners.filter(
            (p) => p.isAvailable && p.activities.some((a) => a.type === 'courier'),
          ).length,
          clients: db.users.filter((u) => u.role === 'client' && inCity(u)).length,
          partners: partners.filter((p) => p.status === 'approved').length,
          series: salesSeries(sales, 14, rt.now()),
          byCity: CITIES.map((c) => {
            const ofCity = db.orders.filter((o) => o.cityId === c.id && o.status === 'delivered');
            return {
              cityId: c.id,
              orders: ofCity.length,
              sales: ofCity.reduce((s, o) => s + o.total.amount, 0),
            };
          }),
        };
      }),

    listOrders: () => read('admin.operations.view', (db) => db.orders),
    getOrder: (id) => read('admin.operations.view', (db) => find(db.orders, id, 'Commande')),
    listRides: () => read('admin.operations.view', (db) => db.rides),
    listPartners: () => read('admin.partners.view', (db) => db.partners),
    getPartnerFile: (id) => read('admin.kyc.view', (db) => partnerFile(db, id)),

    decidePartner: (id, status, reason) => {
      const suspends = ['suspended', 'terminated'].includes(status);
      if (status !== 'approved' && status !== 'under_review' && !reason.trim()) {
        return Promise.reject(new AppError('validation_error', 'Indiquez le motif.'));
      }
      return write(
        suspends ? 'admin.partners.suspend' : 'admin.kyc.decide',
        `Dossier : ${status}`,
        { kind: 'partner', id },
        (db) => applyPartnerDecision(db, rt, id, status, reason),
      );
    },

    decideDocument: (id, status, reason) =>
      write('admin.kyc.decide', `Justificatif : ${status}`, { kind: 'document', id }, (db) => {
        const document = find(db.kycDocuments, id, 'Document');
        document.status = status;
        document.rejectionReason = reason;
      }),

    assignCourier: (deliveryId, courierId) =>
      write(
        'admin.operations.manage',
        'Coursier affecté',
        { kind: 'delivery', id: deliveryId },
        (db) => {
          courierAccept(db, rt, deliveryId, courierId);
        },
      ),

    cancelOrder: (id, reason) =>
      write(
        'admin.operations.manage',
        `Commande annulée : ${reason}`,
        { kind: 'order', id },
        (db) => {
          const order = findOrder(db, id);
          if (!['payment_pending', 'pending', 'confirmed'].includes(order.status)) {
            throw conflict('Cette commande ne peut plus être annulée.');
          }
          clientCancel(db, rt, order);
        },
      ),

    listClients: () =>
      read('admin.operations.view', (db) =>
        db.users
          .filter((u) => u.role === 'client')
          .map((u) => {
            const orders = db.orders.filter((o) => o.clientId === u.id);
            const paid = orders.filter((o) => o.status === 'delivered');
            return {
              ...u,
              orders: orders.length,
              spent: paid.reduce((s, o) => s + o.total.amount, 0),
            };
          }),
      ),

    listReviews: () => read('admin.complaints.view', (db) => db.reviews),
    setReviewHidden: (id, hidden) =>
      write(
        'admin.complaints.manage',
        hidden ? 'Avis masqué' : 'Avis rétabli',
        { kind: 'review', id },
        (db) => {
          find(db.reviews, id, 'Avis').isHidden = hidden;
        },
      ),

    listComplaints: () => read('admin.complaints.view', (db) => db.complaints),
    updateComplaint: (id, status, resolution) =>
      write(
        'admin.complaints.manage',
        `Réclamation : ${status}`,
        { kind: 'complaint', id },
        (db) => {
          const complaint = find(db.complaints, id, 'Réclamation');
          complaint.status = status;
          if (resolution) complaint.resolution = resolution;
          if (status === 'resolved') complaint.resolvedAt = nowIso(rt);
          notify(db, rt, complaint.authorId, {
            kind: 'system',
            title: 'Réclamation mise à jour',
            body: resolution || complaint.subject,
          });
          return complaint;
        },
      ),

    listPayments: () => read('admin.finance.view', (db) => db.payments),
    listRefunds: () => read('admin.finance.view', (db) => db.refunds),
    decideRefund: (id, approve) =>
      write(
        'admin.finance.export',
        approve ? 'Remboursement approuvé' : 'Remboursement refusé',
        { kind: 'refund', id },
        (db) => {
          const refund = find(db.refunds, id, 'Remboursement');
          if (refund.status !== 'requested') throw conflict('Remboursement déjà traité.');
          refund.status = approve ? 'approved' : 'declined';
          refund.decidedAt = nowIso(rt);
        },
      ),
    listPayouts: () => read('admin.finance.view', (db) => db.payouts),
    markPayoutPaid: (id) =>
      write('admin.finance.export', 'Versement marqué payé', { kind: 'payout', id }, (db) => {
        const payout = find(db.payouts, id, 'Versement');
        payout.status = 'paid';
        payout.paidAt = nowIso(rt);
      }),

    listCampaigns: () => read('admin.complaints.view', (db) => db.campaigns),
    sendCampaign: (input) =>
      write(
        'admin.complaints.manage',
        `Campagne envoyée : ${input.title}`,
        { kind: 'campaign', id: 'new' },
        (db) => {
          if (!input.title.trim() || !input.body.trim()) {
            throw new AppError('validation_error', 'Indiquez un titre et un message.');
          }
          const campaign = {
            ...input,
            id: newId('cam', rt),
            status: 'sent' as const,
            createdAt: nowIso(rt),
            sentAt: nowIso(rt),
          };
          db.campaigns.unshift(campaign);
          const roles = { clients: ['client'], partners: ['partner'], all: ['client', 'partner'] };
          for (const u of db.users) {
            if (!roles[input.audience].includes(u.role)) continue;
            if (input.cityId && u.cityId !== input.cityId) continue;
            notify(db, rt, u.id, { kind: 'system', title: input.title, body: input.body });
          }
          return campaign;
        },
      ),

    listTerms: () => read('admin.dashboard', (db) => db.termsVersions),
    listTermsAcceptances: () => read('admin.dashboard', (db) => db.termsAcceptances),
    publishTerms: (id, versionLabel) =>
      write(
        'admin.terms.publish',
        `Conditions publiées : ${versionLabel}`,
        { kind: 'terms', id },
        (db) => {
          const current = find(db.termsVersions, id, 'Conditions');
          current.versionLabel = versionLabel;
          current.publishedAt = nowIso(rt);
          for (const p of db.partners) {
            if (p.status !== 'approved') continue;
            notify(db, rt, p.userId, {
              kind: 'partner_account',
              title: 'Nouvelle version des conditions',
              body: 'Relisez et acceptez les conditions depuis votre espace.',
            });
          }
          return current;
        },
      ),

    getSettings: () => read('admin.dashboard', (db) => db.settings),
    updateSettings: (patch) =>
      write(
        'admin.settings.manage',
        'Paramètres modifiés',
        { kind: 'settings', id: 'platform' },
        (db) => Object.assign(db.settings, patch),
      ),

    listTeam: () => read('admin.users.manage', (db) => db.users.filter((u) => u.role === 'admin')),
    saveTeamMember: (input) =>
      write(
        'admin.users.manage',
        'Équipe modifiée',
        { kind: 'user', id: input.id ?? 'new' },
        (db) => {
          const email = input.email.trim().toLowerCase();
          if (!/^\S+@\S+\.\S+$/.test(email) || input.roles.length === 0) {
            throw new AppError('validation_error', 'Indiquez un e-mail valide et un rôle.');
          }
          const existing = db.users.find((u) => u.id === input.id);
          const user: User = {
            ...existing,
            id: existing?.id ?? newId('usr', rt),
            role: 'admin',
            firstName: input.firstName,
            lastName: input.lastName,
            email,
            adminRoles: input.roles,
            isDemo: true,
            createdAt: existing?.createdAt ?? nowIso(rt),
          };
          if (existing) Object.assign(existing, user);
          else db.users.push(user);
          return user;
        },
      ),
    listAudit: () => read('admin.audit.view', (db) => db.auditLogs),
  };
}
