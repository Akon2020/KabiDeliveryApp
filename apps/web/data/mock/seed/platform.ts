import {
  addMoney,
  money,
  type Order,
  type OrderItem,
  type Partner,
  type Payment,
  type Product,
  type Ride,
  type User,
} from '@/domain';
import type { MockDb } from '../db';

const iso = (ms: number) => new Date(ms).toISOString();
const MIN = 60_000;
const DAY = 24 * 60 * MIN;

/** Adresses et clients fictifs, réutilisés par le simulateur. */
export const DEMO_CLIENTS: { id: string; name: [string, string]; phone: string; city: string }[] = [
  { id: 'usr_client_d1', name: ['Merveille', 'Kasongo'], phone: '+243810000011', city: 'kinshasa' },
  { id: 'usr_client_d2', name: ['Christian', 'Ngoy'], phone: '+243810000012', city: 'kinshasa' },
  { id: 'usr_client_d3', name: ['Ruth', 'Lubaki'], phone: '+243810000013', city: 'kinshasa' },
  { id: 'usr_client_d4', name: ['Benjamin', 'Safari'], phone: '+243810000014', city: 'goma' },
  { id: 'usr_client_d5', name: ['Neema', 'Zawadi'], phone: '+243810000015', city: 'bukavu' },
  { id: 'usr_client_d6', name: ['Josué', 'Lotsove'], phone: '+243810000016', city: 'bunia' },
];

const DEMO_DROPOFF: Record<string, string> = {
  kinshasa: 'Avenue Kabambare 88, Lingwala',
  goma: 'Avenue des Orchidées 14, Himbi',
  bukavu: 'Avenue du Lac 7, Nguba',
  bunia: 'Boulevard de la Libération 23, Lumumba',
};

export interface DemoOrderInput {
  id: string;
  reference: string;
  at: number;
  client: { id: string; firstName: string; lastName: string; phone?: string };
  partner: Partner;
  products: Product[];
  quantity: number;
  stage: 'pending' | 'ready' | 'delivered';
  pin?: string;
}

/** Construit une commande de démonstration complète (jeu de données et simulateur). */
export function buildDemoOrder(input: DemoOrderInput): Order {
  const { id, at, partner, stage } = input;
  const done = stage === 'delivered';
  const items: OrderItem[] = input.products.map((p, i) => ({
    id: `${id}_itm${i}`,
    partnerId: partner.id,
    productId: p.id,
    name: p.name,
    unitPrice: p.price,
    quantity: i === 0 ? input.quantity : 1,
    imageUrl: p.imageUrl,
  }));
  const subtotal = money(items.reduce((s, i) => s + i.unitPrice.amount * i.quantity, 0));
  const fee = money(subtotal.amount > 15000 ? 1500 : 2000);
  const address = { line: DEMO_DROPOFF[partner.cityId] ?? 'Centre-ville', cityId: partner.cityId };
  const pickup = {
    line: partner.address ?? '',
    cityId: partner.cityId,
    districtId: partner.districtId,
  };
  const step = (status: string, min: number) => ({ status, at: iso(at + min * MIN) });
  return {
    id,
    reference: input.reference,
    kind: 'products',
    clientId: input.client.id,
    clientName: `${input.client.firstName} ${input.client.lastName}`,
    clientPhone: input.client.phone ?? '',
    cityId: partner.cityId,
    items,
    partnerOrders: [
      {
        id: `${id}_po`,
        partnerId: partner.id,
        partnerName: partner.displayName,
        itemIds: items.map((i) => i.id),
        subtotal,
        status: done ? 'picked_up' : stage,
        pickupAddress: pickup,
        history: [
          step('pending', 0),
          ...(stage === 'pending' ? [] : [step(done ? 'picked_up' : 'ready', done ? 35 : 0)]),
        ] as Order['partnerOrders'][number]['history'],
      },
    ],
    subtotal,
    deliveryFee: fee,
    total: addMoney(subtotal, fee),
    status: done ? 'delivered' : stage === 'ready' ? 'pickup_ready' : 'pending',
    deliveryAddress: address,
    paymentMethod: input.quantity % 2 === 0 ? 'cash' : 'mpesa',
    paymentStatus: done || input.quantity % 2 === 1 ? 'success' : 'pending',
    deliveryPin: input.pin ?? '1234',
    delivery:
      stage === 'pending'
        ? undefined
        : {
            id: `${id}_dlv`,
            orderId: id,
            courierPartnerId: done ? DEMO_COURIERS[partner.cityId] : undefined,
            stops: [
              {
                partnerOrderId: `${id}_po`,
                address: pickup,
                pickedUpAt: done ? iso(at + 35 * MIN) : undefined,
              },
            ],
            dropoff: address,
            status: done ? 'delivered' : 'pending',
            fee,
            history: [step('pending', 0), ...(done ? [step('delivered', 55)] : [])] as NonNullable<
              Order['delivery']
            >['history'],
          },
    history: [step('pending', 0), ...(done ? [step('delivered', 55)] : [])] as Order['history'],
    channel: input.quantity === 1 ? 'web' : 'mobile',
    createdAt: iso(at),
    updatedAt: iso(at + (done ? 55 : 0) * MIN),
  };
}

const DEMO_COURIERS: Record<string, string> = {
  kinshasa: 'prt_kin_coursier',
  goma: 'prt_goma_coursier',
  bukavu: 'prt_bkv_agent',
  bunia: 'prt_bunia_agent',
};

interface SeedContext {
  users: User[];
  partners: Partner[];
  products: Product[];
  orders: Order[];
}

/** Historique et données d'administration de démonstration. DONNÉES FICTIVES. */
export function seedPlatform(now: number, ctx: SeedContext) {
  const createdAt = iso(now - 50 * DAY);
  const clients: User[] = DEMO_CLIENTS.map((c) => ({
    id: c.id,
    role: 'client',
    firstName: c.name[0],
    lastName: c.name[1],
    phone: c.phone,
    cityId: c.city,
    isDemo: true,
    createdAt,
  }));

  const orders: Order[] = [];
  const payments: Payment[] = [];
  const shops = ctx.partners.filter(
    (p) => p.status === 'approved' && ctx.products.some((x) => x.partnerId === p.id),
  );
  let n = 100200;
  for (let day = 29; day >= 0; day -= 1) {
    for (let k = 0; k < 2 + (day % 3); k += 1) {
      const partner = shops[(day * 3 + k * 5) % shops.length]!;
      if (partner.activities.some((a) => a.type === 'pharmacy')) continue;
      const cityClients = clients.filter((c) => c.cityId === partner.cityId);
      const client = cityClients[(day + k) % cityClients.length]!;
      const products = ctx.products.filter((p) => p.partnerId === partner.id).slice(0, 1 + (k % 2));
      n -= 1;
      const order = buildDemoOrder({
        id: `ord_hist_${day}_${k}`,
        reference: `KB-${n}`,
        at: now - day * DAY - (2 + k * 2) * 60 * MIN,
        client,
        partner,
        products,
        quantity: 1 + ((day + k) % 3),
        stage: 'delivered',
      });
      orders.push(order);
      payments.push({
        id: `pay_hist_${day}_${k}`,
        payable: { kind: 'order', id: order.id },
        userId: client.id,
        method: order.paymentMethod,
        phoneNumber: client.phone,
        amount: order.total,
        status: 'success',
        transactionRef: `DEMO-TXN-${n}`,
        createdAt: order.createdAt,
        completedAt: order.createdAt,
      });
    }
  }
  orders.reverse();
  payments.reverse();

  const place = (line: string) => ({ line, cityId: 'kinshasa' });
  const ride = (
    id: string,
    ref: string,
    daysAgo: number,
    kind: Ride['vehicleKind'],
    fare: number,
    client: User,
    status: Ride['status'],
  ): Ride => {
    const driver = kind === 'moto' ? 'prt_kin_moto' : 'prt_kin_taxi';
    const at = now - daysAgo * DAY - 3 * 60 * MIN;
    return {
      id,
      reference: ref,
      clientId: client.id,
      clientName: `${client.firstName} ${client.lastName}`,
      clientPhone: client.phone ?? '',
      cityId: 'kinshasa',
      vehicleKind: kind,
      pickup: place('Avenue de la Justice 45, Gombe'),
      destination: place('Marché central, Kinshasa'),
      fare: money(fare),
      status,
      driverPartnerId: driver,
      driverName: kind === 'moto' ? 'Fiston Ilunga' : 'Joseph Tshibanda',
      driverPhone: kind === 'moto' ? '+243810000110' : '+243810000109',
      paymentMethod: 'cash',
      paymentStatus: status === 'completed' ? 'success' : 'cancelled',
      history: [
        { status: 'requested', at: iso(at) },
        { status, at: iso(at + 25 * MIN) },
      ],
      createdAt: iso(at),
    };
  };
  const grace = ctx.users.find((u) => u.id === 'usr_client_kin')!;
  const rides = [
    ride('rid_demo_1', 'KT-100020', 7, 'car', 9000, grace, 'completed'),
    ride('rid_demo_2', 'KT-100021', 5, 'moto', 3500, clients[0]!, 'completed'),
    ride('rid_demo_3', 'KT-100022', 3, 'moto', 4000, clients[1]!, 'cancelled'),
    ride('rid_demo_4', 'KT-100023', 1, 'car', 11000, clients[2]!, 'completed'),
  ];

  const comments = [
    ['Très bon, livré encore chaud.', 5],
    ['Portion généreuse, je recommande.', 5],
    ['Bonne qualité, un peu de retard.', 4],
    ['Conforme à la photo.', 4],
    ['Emballage à améliorer.', 3],
  ] as const;

  const collections = {
    rides,
    offerings: [
      {
        id: 'off_depannage',
        partnerId: 'prt_kin_elec',
        name: 'Dépannage',
        description: 'Diagnostic et réparation à domicile.',
        pricing: { kind: 'from' as const, price: money(15000) },
        durationMinutes: 60,
        isActive: true,
      },
      {
        id: 'off_prise',
        partnerId: 'prt_kin_elec',
        name: "Installation d'une prise",
        description: 'Fourniture et pose.',
        pricing: { kind: 'fixed' as const, price: money(12000) },
        durationMinutes: 45,
        isActive: true,
      },
      {
        id: 'off_devis',
        partnerId: 'prt_kin_elec',
        name: 'Autre, sur devis',
        description: 'Décrivez votre besoin, le prestataire vous répond.',
        pricing: { kind: 'quote' as const },
        isActive: true,
      },
    ],
    bookings: [
      {
        id: 'bkg_demo_1',
        clientId: clients[0]!.id,
        clientName: 'Merveille Kasongo',
        partnerId: 'prt_kin_elec',
        partnerName: 'Électricité Bandal Services',
        serviceOfferingId: 'off_depannage',
        serviceName: 'Dépannage',
        startsAt: iso(now + 2 * DAY),
        address: place('Avenue Kasa-Vubu 31, Bandalungwa'),
        status: 'requested' as const,
        history: [{ status: 'requested' as const, at: iso(now - 60 * MIN) }],
        createdAt: iso(now - 60 * MIN),
      },
    ],
    quotes: [
      {
        id: 'qte_demo_1',
        clientId: clients[1]!.id,
        clientName: 'Christian Ngoy',
        partnerId: 'prt_kin_elec',
        partnerName: 'Électricité Bandal Services',
        serviceOfferingId: 'off_devis',
        description: "Refaire l'éclairage d'une salle de 40 m2.",
        status: 'requested' as const,
        createdAt: iso(now - 3 * 60 * MIN),
      },
    ],
    reviews: orders.slice(0, 12).map((o, i) => ({
      id: `rev_demo_${i}`,
      authorId: o.clientId,
      authorName: o.clientName,
      target: { kind: 'partner' as const, id: o.partnerOrders[0]!.partnerId },
      transaction: { kind: 'order' as const, id: o.id },
      rating: comments[i % comments.length]![1],
      comment: comments[i % comments.length]![0],
      createdAt: o.updatedAt,
    })),
    conversations: [
      {
        id: 'cnv_support_kin',
        kind: 'support' as const,
        participantIds: ['usr_client_kin', 'usr_admin_support'],
        title: 'Support Kabi',
        subtitle: 'Assistance',
        lastMessageAt: iso(now - DAY),
      },
    ],
    messages: [
      {
        id: 'msg_support_1',
        conversationId: 'cnv_support_kin',
        senderId: 'usr_admin_support',
        body: 'Bonjour, comment pouvons-nous vous aider ?',
        sentAt: iso(now - DAY),
      },
    ],
    complaints: [
      ['Article manquant', 'Il manquait une boisson dans ma commande.', 'open'],
      ['Retard de livraison', 'La commande est arrivée avec 40 minutes de retard.', 'in_progress'],
      ['Course plus chère que prévu', 'Le conducteur a demandé un supplément.', 'open'],
      ['Article abîmé', "L'emballage était ouvert à la réception.", 'resolved'],
    ].map(([subject, description, status], i) => ({
      id: `cmp_demo_${i}`,
      authorId: clients[i]!.id,
      authorName: `${clients[i]!.firstName} ${clients[i]!.lastName}`,
      subject: subject!,
      description: description!,
      related: { kind: 'order' as const, id: orders[i]!.id },
      status: status as 'open' | 'in_progress' | 'resolved',
      createdAt: iso(now - (i + 1) * 7 * 60 * MIN),
      resolvedAt: status === 'resolved' ? iso(now - 2 * 60 * MIN) : undefined,
      resolution: status === 'resolved' ? 'Article remplacé par le commerce.' : undefined,
    })),
    auditLogs: [
      ['usr_admin_kyc', 'Équipe conformité', 'Dossier approuvé', 'partner', 'prt_kin_moto'],
      ['usr_admin_finance', 'Équipe finance', 'Relevé généré', 'payout', 'pyt_demo_1'],
      ['usr_admin_operations', 'Équipe opérations', 'Coursier réaffecté', 'order', 'ord_demo_001'],
      ['usr_admin_super_admin', 'Super administration', 'Ville activée', 'city', 'bunia'],
    ].map(([actorId, actorName, action, kind, id], i) => ({
      id: `aud_demo_${i}`,
      actorId: actorId!,
      actorName: actorName!,
      action: action!,
      target: { kind: kind!, id: id! },
      createdAt: iso(now - (i + 1) * 9 * 60 * MIN),
    })),
    promotions: [
      {
        id: 'pro_demo_1',
        partnerId: 'prt_kin_saveurs',
        title: 'Poulet moambé en tête d’affiche',
        productIds: ['prd_moambe'],
        kind: 'headline' as const,
        startsAt: iso(now - 2 * DAY),
        endsAt: iso(now + 5 * DAY),
      },
    ],
    addresses: [
      ['adr_1', 'home', 'Maison', 'Avenue de la Justice 45, Gombe', '2e étage, portail bleu', true],
      ['adr_2', 'work', 'Bureau', 'Boulevard du 30 Juin 120, Gombe', undefined, false],
      ['adr_3', 'other', 'Chez maman', '7e rue 15, Limete', undefined, false],
    ].map(([id, kind, label, line, details, isDefault]) => ({
      id: id as string,
      userId: 'usr_client_kin',
      kind: kind as 'home' | 'work' | 'other',
      label: label as string,
      line: line as string,
      details: details as string | undefined,
      cityId: 'kinshasa',
      districtId: 'kinshasa-gombe',
      isDefault: isDefault as boolean,
    })),
    wallets: [
      {
        id: 'wal_1',
        userId: 'usr_client_kin',
        method: 'mpesa' as const,
        phoneNumber: '+243810000001',
        isDefault: true,
      },
      {
        id: 'wal_2',
        userId: 'usr_client_kin',
        method: 'airtel' as const,
        phoneNumber: '+243990000001',
        isDefault: false,
      },
    ],
    favorites: [{ userId: 'usr_client_kin', partnerId: 'prt_kin_saveurs' }],
    accountEvents: [
      {
        id: 'acc_demo_1',
        userId: 'usr_client_kin',
        at: iso(now - 4 * DAY),
        title: 'Numéro de téléphone vérifié',
        detail: 'Code SMS',
      },
    ],
    campaigns: [
      {
        id: 'cam_demo_1',
        title: 'Bienvenue à Bunia',
        body: 'Les commerces de Bunia arrivent sur Kabi.',
        audience: 'clients' as const,
        cityId: 'bunia',
        status: 'sent' as const,
        createdAt: iso(now - 12 * DAY),
        sentAt: iso(now - 12 * DAY),
      },
    ],
    refunds: [0, 1, 2].map((i) => ({
      id: `rfd_demo_${i}`,
      reference: `RMB-00${i + 1}`,
      orderId: orders[i]!.id,
      userId: orders[i]!.clientId,
      clientName: orders[i]!.clientName,
      amount: i === 0 ? orders[i]!.total : money(4500),
      reason: ['Commande refusée par le commerce', 'Article manquant', 'Article abîmé'][i]!,
      status: (['requested', 'requested', 'approved'] as const)[i]!,
      createdAt: iso(now - (i + 1) * 5 * 60 * MIN),
      decidedAt: i === 2 ? iso(now - 60 * MIN) : undefined,
    })),
    payouts: shops.slice(0, 5).map((p, i) => ({
      id: `pyt_demo_${i}`,
      reference: `VRS-00${i + 1}`,
      partnerId: p.id,
      partnerName: p.displayName,
      periodLabel: 'Semaine précédente',
      grossSales: money(
        orders
          .filter((o) => o.partnerOrders[0]?.partnerId === p.id)
          .reduce((s, o) => s + o.subtotal.amount, 0),
      ),
      status: i > 2 ? ('paid' as const) : ('pending' as const),
      createdAt: iso(now - 2 * DAY),
      paidAt: i > 2 ? iso(now - DAY) : undefined,
    })),
    settings: {
      inactiveCityIds: [],
      pausedActivities: [],
      maintenanceMessage: '',
      supportPhone: '',
      supportEmail: '',
    },
  } satisfies Partial<MockDb>;

  return { clients, orders, payments, collections };
}
