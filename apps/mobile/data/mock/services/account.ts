import {
  formatRdcPhone,
  normalizeRdcPhone,
  PAYMENT_METHOD_LABELS,
  RIDE_STATUS,
  type ActivityEntry,
  type User,
} from '@/domain';
import type { AccountService } from '../../contracts';
import { AppError, notFound } from '../../errors';
import type { MockDb } from '../db';
import {
  newId,
  normalizeText,
  nowIso,
  requireSessionUser,
  simulateNetwork,
  type MockRuntime,
} from '../runtime';

const ORDER_EVENTS: Record<string, [order: string, parcel: string]> = {
  in_transit: ['en livraison', 'en livraison'],
  delivered: ['livrée', 'livré'],
  rejected: ['refusée', 'refusé'],
  cancelled: ['annulée', 'annulé'],
};

/** Journal déduit des opérations enregistrées : aucune ligne n'est saisie à la main. */
export function buildActivity(db: Readonly<MockDb>, user: User): ActivityEntry[] {
  const entries: ActivityEntry[] = [];
  for (const order of db.orders.filter((o) => o.clientId === user.id)) {
    const isParcel = order.kind === 'parcel';
    const kind = isParcel ? 'parcel' : 'order';
    const shops = order.partnerOrders.length;
    const names = order.partnerOrders.map((p) => p.partnerName).join(', ');
    const link = { kind: 'order' as const, id: order.id };
    entries.push({
      id: `${order.id}_new`,
      at: order.createdAt,
      kind,
      title: isParcel
        ? `Envoi de colis ${order.reference}`
        : `Commande passée chez ${shops} commerce${shops > 1 ? 's' : ''}`,
      detail: isParcel ? (order.parcel?.description ?? '') : names,
      link,
      hasReceipt: false,
    });
    for (const event of order.history) {
      const label = ORDER_EVENTS[event.status];
      if (!label) continue;
      const delivered = event.status === 'delivered';
      entries.push({
        id: `${order.id}_${event.status}`,
        at: event.at,
        kind,
        title: `${isParcel ? 'Colis' : 'Commande'} ${order.reference} ${label[isParcel ? 1 : 0]}`,
        detail: delivered
          ? 'Code de remise validé'
          : event.status === 'in_transit'
            ? `Prise en charge par ${order.delivery?.courierName ?? 'un coursier'}`
            : names,
        amount: delivered ? order.total : undefined,
        link,
        hasReceipt: delivered,
      });
    }
  }
  for (const p of db.payments.filter((x) => x.userId === user.id && x.method !== 'cash')) {
    const order = db.orders.find((o) => o.id === p.payable.id);
    const details = [order?.reference, p.transactionRef ? `réf. ${p.transactionRef}` : null];
    entries.push({
      id: p.id,
      at: p.completedAt ?? p.createdAt,
      kind: 'payment',
      title: `Paiement ${PAYMENT_METHOD_LABELS[p.method]} ${p.status === 'failed' ? 'refusé' : 'confirmé'}`,
      detail: details.filter(Boolean).join(', '),
      amount: p.amount,
      link: order && { kind: 'order', id: order.id },
      hasReceipt: p.status === 'success',
    });
  }
  for (const ride of db.rides.filter((r) => r.clientId === user.id)) {
    const last = ride.history[ride.history.length - 1];
    entries.push({
      id: ride.id,
      at: last?.at ?? ride.createdAt,
      kind: 'ride',
      title: `${RIDE_STATUS[ride.status].label}, ${ride.reference}`,
      detail: `${ride.pickup.line} vers ${ride.destination.line}`,
      amount: ride.status === 'completed' ? ride.fare : undefined,
      link: { kind: 'ride', id: ride.id },
      hasReceipt: ride.status === 'completed',
    });
  }
  for (const e of db.accountEvents.filter((x) => x.userId === user.id)) {
    entries.push({
      id: e.id,
      at: e.at,
      title: e.title,
      detail: e.detail,
      kind: 'account',
      hasReceipt: false,
    });
  }
  return entries.sort((a, b) => b.at.localeCompare(a.at));
}

export function createMockAccountService(rt: MockRuntime): AccountService {
  const me = () => requireSessionUser(rt.store.read());
  const log = (db: MockDb, userId: string, title: string, detail: string) => {
    const event = { id: newId('acc', rt), userId, at: nowIso(rt), title, detail };
    db.accountEvents.unshift(event);
    return event;
  };
  const write = async <T>(fn: (db: MockDb, user: User) => T): Promise<T> => {
    await simulateNetwork(rt);
    me();
    return rt.store.mutate((db) => fn(db, requireSessionUser(db)));
  };
  const phoneOrThrow = (raw: string) => {
    const phone = normalizeRdcPhone(raw);
    if (phone) return phone;
    throw new AppError('validation_error', 'Numéro de téléphone invalide.', {
      fieldErrors: { phone: ['Numéro de téléphone invalide.'] },
    });
  };

  return {
    async register(input) {
      await simulateNetwork(rt);
      const phone = phoneOrThrow(input.phone);
      if (rt.store.read().users.some((u) => u.phone === phone)) {
        throw new AppError('conflict', 'Un compte existe déjà avec ce numéro. Connectez-vous.', {
          fieldErrors: { phone: ['Un compte existe déjà avec ce numéro.'] },
        });
      }
      const user: User = {
        id: newId('usr', rt),
        role: 'client',
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        phone,
        email: input.email?.trim() || undefined,
        cityId: input.cityId,
        isDemo: true,
        createdAt: nowIso(rt),
      };
      return rt.store.mutate((db) => {
        db.users.push(user);
        log(db, user.id, 'Compte créé', formatRdcPhone(phone));
        return user;
      });
    },

    updateProfile: (patch) =>
      write((db, user) => {
        Object.assign(user, patch);
        log(db, user.id, 'Profil modifié', 'Informations personnelles');
        return user;
      }),

    async listAddresses() {
      await simulateNetwork(rt);
      const { id } = me();
      return rt.store
        .read()
        .addresses.filter((a) => a.userId === id)
        .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
    },

    saveAddress: (input) =>
      write((db, user) => {
        const mine = db.addresses.filter((a) => a.userId === user.id);
        const isDefault = input.isDefault || mine.length === 0;
        if (isDefault) for (const a of mine) a.isDefault = false;
        const address = { ...input, isDefault, id: input.id ?? newId('adr', rt), userId: user.id };
        const index = db.addresses.findIndex((a) => a.id === address.id && a.userId === user.id);
        if (index >= 0) db.addresses[index] = address;
        else db.addresses.push(address);
        return address;
      }),

    deleteAddress: (id) =>
      write((db, user) => {
        db.addresses = db.addresses.filter((a) => !(a.id === id && a.userId === user.id));
        const rest = db.addresses.filter((a) => a.userId === user.id);
        if (rest[0] && !rest.some((a) => a.isDefault)) rest[0].isDefault = true;
      }),

    async listWallets() {
      await simulateNetwork(rt);
      const { id } = me();
      return rt.store.read().wallets.filter((w) => w.userId === id);
    },

    async saveWallet(method, raw) {
      const phoneNumber = phoneOrThrow(raw);
      return write((db, user) => {
        const mine = db.wallets.filter((w) => w.userId === user.id);
        const existing = mine.find((w) => w.method === method);
        if (existing) {
          existing.phoneNumber = phoneNumber;
          return existing;
        }
        const wallet = {
          id: newId('wal', rt),
          userId: user.id,
          method,
          phoneNumber,
          isDefault: mine.length === 0,
        };
        db.wallets.push(wallet);
        return wallet;
      });
    },

    setDefaultWallet: (id) =>
      write((db, user) => {
        for (const w of db.wallets) if (w.userId === user.id) w.isDefault = w.id === id;
      }),

    deleteWallet: (id) =>
      write((db, user) => {
        db.wallets = db.wallets.filter((w) => !(w.id === id && w.userId === user.id));
      }),

    async listFavorites() {
      await simulateNetwork(rt);
      const { id } = me();
      const db = rt.store.read();
      const ids = db.favorites.filter((f) => f.userId === id).map((f) => f.partnerId);
      return db.storefronts.filter((s) => ids.includes(s.partnerId));
    },

    toggleFavorite: (partnerId) =>
      write((db, user) => {
        if (!db.partners.some((p) => p.id === partnerId)) throw notFound('Commerce');
        const before = db.favorites.length;
        db.favorites = db.favorites.filter(
          (f) => !(f.userId === user.id && f.partnerId === partnerId),
        );
        if (db.favorites.length < before) return false;
        db.favorites.push({ userId: user.id, partnerId });
        return true;
      }),

    async listActivity(query = {}) {
      await simulateNetwork(rt);
      const search = query.search ? normalizeText(query.search) : null;
      return buildActivity(rt.store.read(), me()).filter(
        (e) =>
          (!query.kinds || query.kinds.includes(e.kind)) &&
          (!query.from || e.at >= query.from) &&
          (!query.to || e.at <= query.to) &&
          (!search || normalizeText(`${e.title} ${e.detail}`).includes(search)),
      );
    },

    logEvent: (title, detail) => write((db, user) => log(db, user.id, title, detail)),
  };
}
