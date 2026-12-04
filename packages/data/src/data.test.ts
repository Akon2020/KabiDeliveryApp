import { beforeEach, describe, expect, it } from 'vitest';
import {
  createDataLayer,
  DEMO_ACCOUNTS,
  DEMO_OTP,
  DEMO_PRICING,
  isAppError,
  memoryStorage,
  STORAGE_KEY,
  type DataLayer,
} from './index';

const START = Date.parse('2026-12-05T08:00:00Z');
const kinshasaAddress = { line: 'Avenue de la Justice 45, Gombe', cityId: 'kinshasa' };

let clock = START;
let layer: DataLayer;

async function setup(simulator = true) {
  clock = START;
  let seed = 1;
  layer = await createDataLayer({
    storage: memoryStorage(),
    now: () => clock,
    random: () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    },
    config: {
      latency: { min: 0, max: 0 },
      simulator: { enabled: simulator, actAsPartners: true, actAsCouriers: true } as never,
    },
  });
}

async function loginAs(phone: string) {
  await layer.services.auth.requestOtp(phone);
  return layer.services.auth.verifyOtp(phone, DEMO_OTP);
}

async function advance(ms: number) {
  clock += ms;
  await layer.mock?.simulator.tick();
}

describe('authentification simulée', () => {
  beforeEach(() => setup());

  it('connecte un compte de démonstration avec le code OTP', async () => {
    const session = await loginAs('0810000001');
    expect(session.user.firstName).toBe('Grâce');
    expect(session.user.isDemo).toBe(true);
  });

  it('refuse un code incorrect', async () => {
    await expect(
      layer.services.auth.verifyOtp(DEMO_ACCOUNTS.clientKinshasa, '0000'),
    ).rejects.toSatisfy((e: unknown) => isAppError(e) && e.code === 'validation_error');
  });
});

describe('catalogue', () => {
  beforeEach(() => setup());

  it('filtre les commerces par ville et secteur', async () => {
    const bukavu = await layer.services.catalog.listStorefronts({ cityId: 'bukavu' });
    expect(bukavu.count).toBeGreaterThan(0);
    expect(bukavu.results.every((s) => s.cityId === 'bukavu')).toBe(true);
    const food = await layer.services.catalog.listStorefronts({
      cityId: 'kinshasa',
      sector: 'food',
    });
    expect(food.results.every((s) => s.sector === 'food')).toBe(true);
  });

  it('pagine les résultats', async () => {
    const page = await layer.services.catalog.listProducts({ pageSize: 5 });
    expect(page.results).toHaveLength(5);
    expect(page.next).toBe(2);
    expect(page.previous).toBeNull();
  });

  it('retire puis remet en ligne un produit', async () => {
    await loginAs(DEMO_ACCOUNTS.restaurantKinshasa);
    const withdrawn = await layer.services.catalog.withdrawProduct('prd_moambe');
    expect(withdrawn.status).toBe('withdrawn');
    const published = await layer.services.catalog.publishProduct('prd_moambe');
    expect(published.status).toBe('available');
  });
});

describe('commande multi-vendeurs', () => {
  beforeEach(() => setup());

  it("répartit le panier par partenaire et ajuste les frais au nombre de points d'enlèvement", async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    const lines = [
      { productId: 'prd_moambe', quantity: 1 },
      { productId: 'prd_riz', quantity: 1 },
    ];
    const estimate = await layer.services.orders.estimate(lines);
    expect(estimate.pickupCount).toBe(2);
    expect(estimate.subtotal.amount).toBe(8500 + 9500);
    expect(estimate.deliveryFee.amount).toBe(
      DEMO_PRICING.reducedDeliveryFee + DEMO_PRICING.extraPickupFee,
    );

    const order = await layer.services.orders.create({
      lines,
      deliveryAddress: kinshasaAddress,
      paymentMethod: 'cash',
      channel: 'mobile',
    });
    expect(order.partnerOrders).toHaveLength(2);
    expect(order.status).toBe('pending');
    expect(order.total.amount).toBe(estimate.total.amount);
  });

  it("refuse un article de pharmacie tant que la commande n'est pas activée", async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    await expect(
      layer.services.orders.create({
        lines: [{ productId: 'prd_vitc', quantity: 1 }],
        deliveryAddress: kinshasaAddress,
        paymentMethod: 'cash',
        channel: 'mobile',
      }),
    ).rejects.toThrow(/bientôt disponible/);
  });

  it("refuse un article d'une autre ville", async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    await expect(
      layer.services.orders.create({
        lines: [{ productId: 'prd_bkv_sambaza', quantity: 1 }],
        deliveryAddress: kinshasaAddress,
        paymentMethod: 'cash',
        channel: 'mobile',
      }),
    ).rejects.toThrow(/ville de livraison/);
  });

  it("retourne la même commande pour une même clé d'idempotence", async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    const input = {
      lines: [{ productId: 'prd_riz', quantity: 1 }],
      deliveryAddress: kinshasaAddress,
      paymentMethod: 'cash' as const,
      channel: 'web' as const,
    };
    const a = await layer.services.orders.create(input, { idempotencyKey: 'key-1' });
    const b = await layer.services.orders.create(input, { idempotencyKey: 'key-1' });
    expect(b.id).toBe(a.id);
    expect((await layer.services.orders.listMine()).count).toBe(2);
  });

  it('recalcule le montant après un refus partiel', async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    const order = await layer.services.orders.create({
      lines: [
        { productId: 'prd_moambe', quantity: 1 },
        { productId: 'prd_riz', quantity: 1 },
      ],
      deliveryAddress: kinshasaAddress,
      paymentMethod: 'cash',
      channel: 'mobile',
    });
    await loginAs(DEMO_ACCOUNTS.restaurantKinshasa);
    const po = order.partnerOrders.find((p) => p.partnerId === 'prt_kin_saveurs');
    const updated = await layer.services.orders.rejectPartnerOrder(po!.id, 'Rupture de poulet');
    expect(updated.subtotal.amount).toBe(9500);
    expect(updated.deliveryFee.amount).toBe(DEMO_PRICING.baseDeliveryFee);
    expect(updated.status).toBe('pending');
  });
});

describe('paiement', () => {
  beforeEach(() => setup(false));

  it('envoie la commande aux partenaires seulement après le paiement mobile money', async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    const order = await layer.services.orders.create({
      lines: [{ productId: 'prd_riz', quantity: 1 }],
      deliveryAddress: kinshasaAddress,
      paymentMethod: 'mpesa',
      channel: 'mobile',
    });
    expect(order.status).toBe('payment_pending');
    const payment = await layer.services.payments.payOrder(order.id, {
      phoneNumber: '+243810000001',
    });
    expect(payment.status).toBe('success');
    expect((await layer.services.orders.get(order.id)).status).toBe('pending');
  });

  it("garde la commande en attente de paiement après un refus de l'opérateur", async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    const order = await layer.services.orders.create({
      lines: [{ productId: 'prd_riz', quantity: 1 }],
      deliveryAddress: kinshasaAddress,
      paymentMethod: 'airtel',
      channel: 'mobile',
    });
    const payment = await layer.services.payments.payOrder(order.id, {
      phoneNumber: '+243990000000',
    });
    expect(payment.status).toBe('failed');
    const after = await layer.services.orders.get(order.id);
    expect(after.status).toBe('payment_pending');
    expect(after.paymentStatus).toBe('failed');
    const cancelled = await layer.services.orders.cancel(order.id);
    expect(cancelled.status).toBe('cancelled');
  });
});

describe('parcours complet avec le simulateur', () => {
  beforeEach(() => setup(true));

  it("mène une commande payée en espèces jusqu'à la livraison et enregistre le paiement", async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    const created = await layer.services.orders.create({
      lines: [{ productId: 'prd_brochettes', quantity: 2 }],
      deliveryAddress: kinshasaAddress,
      paymentMethod: 'cash',
      channel: 'mobile',
    });
    for (let i = 0; i < 12; i += 1) await advance(20_000);
    const order = await layer.services.orders.get(created.id);
    expect(order.status).toBe('delivered');
    expect(order.paymentStatus).toBe('success');
    expect(order.delivery?.courierPartnerId).toBeDefined();
    const statuses = order.history.map((h) => h.status);
    expect(statuses).toEqual(
      expect.arrayContaining([
        'pending',
        'confirmed',
        'preparing',
        'pickup_ready',
        'in_transit',
        'delivered',
      ]),
    );
    const payments = await layer.services.payments.listMine();
    expect(payments.results.some((p) => p.payable.id === order.id && p.method === 'cash')).toBe(
      true,
    );
  });

  it("ne pilote pas le partenaire connecté sur l'appareil", async () => {
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    const created = await layer.services.orders.create({
      lines: [{ productId: 'prd_moambe', quantity: 1 }],
      deliveryAddress: kinshasaAddress,
      paymentMethod: 'cash',
      channel: 'mobile',
    });
    await loginAs(DEMO_ACCOUNTS.restaurantKinshasa);
    for (let i = 0; i < 5; i += 1) await advance(20_000);
    const list = await layer.services.orders.listForPartner('prt_kin_saveurs', {
      status: 'pending',
    });
    expect(list.results.some((o) => o.id === created.id)).toBe(true);
  });
});

describe('persistance', () => {
  it('recharge les données après un redémarrage', async () => {
    const storage = memoryStorage();
    const first = await createDataLayer({ storage, config: { latency: { min: 0, max: 0 } } });
    await first.services.auth.verifyOtp(DEMO_ACCOUNTS.clientKinshasa, DEMO_OTP);
    await first.services.orders.create({
      lines: [{ productId: 'prd_riz', quantity: 1 }],
      deliveryAddress: kinshasaAddress,
      paymentMethod: 'cash',
      channel: 'mobile',
    });
    const second = await createDataLayer({ storage, config: { latency: { min: 0, max: 0 } } });
    const mine = await second.services.orders.listMine();
    expect(mine.count).toBe(2);
    expect(await storage.getItem(STORAGE_KEY)).not.toBeNull();
  });

  it('réinitialise la démonstration', async () => {
    await setup(false);
    await loginAs(DEMO_ACCOUNTS.clientKinshasa);
    await layer.mock?.reset();
    expect(await layer.services.auth.getSession()).toBeNull();
  });
});
