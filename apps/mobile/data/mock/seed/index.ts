import {
  ACTIVITIES,
  money,
  TERMS_COMMON,
  TERMS_DOCUMENT,
  TERMS_INTRO,
  TERMS_SERVICE_SECTIONS,
  type AdminRole,
  type KycDocument,
  type Order,
  type Partner,
  type Payment,
  type Product,
  type Storefront,
  type TermsAcceptance,
  type TermsVersion,
  type User,
  type Vehicle,
} from '@/domain';
import { MOCK_SCHEMA_VERSION, type MockDb } from '../db';
import { seedPlatform } from './platform';
import { SEED_PARTNERS, SEED_PRODUCTS } from './catalog';

/** Code OTP unique des comptes de démonstration. */
export const DEMO_OTP = '1234';
/** Mot de passe fictif des comptes d'administration de démonstration. */
export const DEMO_ADMIN_PASSWORD = 'demo-kabi-2026';

export const DEMO_ACCOUNTS = {
  clientKinshasa: '+243810000001',
  clientBukavu: '+243810000003',
  courierKinshasa: '+243810000002',
  restaurantKinshasa: '+243810000101',
  admins: {
    super_admin: 'superadmin@demo.kabi',
    operations: 'operations@demo.kabi',
    kyc: 'kyc@demo.kabi',
    finance: 'finance@demo.kabi',
    support: 'support@demo.kabi',
  } satisfies Record<AdminRole, string>,
} as const;

const iso = (ms: number) => new Date(ms).toISOString();
const MIN = 60_000;
const DAY = 24 * 60 * MIN;

export function buildSeed(now: number = Date.now()): MockDb {
  const createdAt = iso(now - 60 * DAY);

  const users: User[] = [
    {
      id: 'usr_client_kin',
      role: 'client',
      firstName: 'Grâce',
      lastName: 'Mbuyi',
      phone: DEMO_ACCOUNTS.clientKinshasa,
      cityId: 'kinshasa',
      isDemo: true,
      createdAt,
    },
    {
      id: 'usr_client_bkv',
      role: 'client',
      firstName: 'Patrick',
      lastName: 'Bahati',
      phone: DEMO_ACCOUNTS.clientBukavu,
      cityId: 'bukavu',
      isDemo: true,
      createdAt,
    },
    ...(Object.entries(DEMO_ACCOUNTS.admins) as [AdminRole, string][]).map(
      ([role, email]): User => ({
        id: `usr_admin_${role}`,
        role: 'admin',
        firstName: 'Compte',
        lastName: `démo ${role.replace('_', ' ')}`,
        email,
        adminRoles: [role],
        isDemo: true,
        createdAt,
      }),
    ),
  ];

  const partners: Partner[] = [];
  const storefronts: Storefront[] = [];
  const vehicles: Vehicle[] = [];
  const kycDocuments: KycDocument[] = [];
  const termsAcceptances: TermsAcceptance[] = [];

  for (const sp of SEED_PARTNERS) {
    const userId = `usr_${sp.id.slice(4)}`;
    const status = sp.status ?? 'approved';
    const meta = ACTIVITIES[sp.activity];
    users.push({
      id: userId,
      role: 'partner',
      firstName: sp.contact[0],
      lastName: sp.contact[1],
      phone: sp.phone,
      cityId: sp.cityId,
      partnerId: sp.id,
      isDemo: true,
      createdAt,
    });
    const slug =
      meta.family === 'commerce' || meta.family === 'services' ? slugify(sp.name) : undefined;
    partners.push({
      id: sp.id,
      userId,
      displayName: sp.name,
      activities: [
        {
          type: sp.activity,
          status,
          courierEmployment: sp.courierEmployment,
          acceptedTermsVersionId:
            status === 'approved' && meta.termsSection ? `terms_${meta.termsSection}` : undefined,
          approvedCategories:
            sp.activity === 'pharmacy' ? ['Vitamines', 'Premiers soins'] : undefined,
        },
      ],
      status,
      cityId: sp.cityId,
      districtId: sp.districtId,
      address: sp.address,
      contactName: `${sp.contact[0]} ${sp.contact[1]}`,
      contactPhone: sp.phone,
      openingHours: [1, 2, 3, 4, 5, 6].map((day) => ({
        day: day as 1 | 2 | 3 | 4 | 5 | 6,
        opensAt: '08:00',
        closesAt: '21:00',
      })),
      isAvailable: status === 'approved',
      isPaused: false,
      ratingAverage: status === 'approved' ? 4.2 + (sp.id.length % 7) / 10 : undefined,
      ratingCount: status === 'approved' ? 12 + (sp.id.length % 30) : 0,
      storefrontSlug: slug,
      statusHistory: [
        { status: 'submitted', at: iso(now - 40 * DAY) },
        ...(status === 'approved'
          ? [{ status: 'approved' as const, at: iso(now - 35 * DAY) }]
          : []),
        ...(status === 'under_review'
          ? [{ status: 'under_review' as const, at: iso(now - DAY) }]
          : []),
      ],
      createdAt,
    });
    if (slug && sp.sector) {
      storefronts.push({
        partnerId: sp.id,
        slug,
        name: sp.name,
        tagline: sp.tagline,
        sector: sp.sector,
        cityId: sp.cityId,
        districtId: sp.districtId,
        isPublished: status === 'approved',
      });
    }
    if (sp.vehicle) {
      vehicles.push({
        id: `veh_${sp.id.slice(4)}`,
        partnerId: sp.id,
        kind: sp.vehicle.kind,
        make: sp.vehicle.make,
        model: sp.vehicle.model,
        year: 2019,
        color: sp.vehicle.color,
        plate: sp.vehicle.plate,
        chassisNumber: 'DEMO-CHASSIS-0000',
        seats: sp.vehicle.kind === 'moto' ? 1 : 4,
        status: 'approved',
        ownedByThirdParty: false,
      });
    }
    for (const type of meta.requiredDocuments) {
      kycDocuments.push({
        id: `kyc_${sp.id.slice(4)}_${type}`,
        partnerId: sp.id,
        type,
        fileName: `${type}-exemple.jpg`,
        status: status === 'approved' ? 'accepted' : 'pending',
        uploadedAt: iso(now - (status === 'approved' ? 40 : 1) * DAY),
      });
    }
    if (status === 'approved') {
      termsAcceptances.push({
        id: `tac_${sp.id.slice(4)}`,
        partnerId: sp.id,
        activityType: sp.activity,
        termsVersionIds: [
          'terms_common',
          ...(meta.termsSection ? [`terms_${meta.termsSection}`] : []),
        ],
        acceptedAt: iso(now - 40 * DAY),
        channel: 'mobile',
      });
    }
  }

  const partnerCity = new Map(partners.map((p) => [p.id, p.cityId]));
  const products: Product[] = SEED_PRODUCTS.map((sp) => ({
    id: sp.id,
    partnerId: sp.partnerId,
    sector: storefronts.find((s) => s.partnerId === sp.partnerId)?.sector ?? 'other',
    category: sp.category,
    name: sp.name,
    description: sp.description,
    imageUrl: sp.image,
    price: money(sp.price),
    stock: sp.stock,
    status: sp.withdrawn ? 'withdrawn' : sp.stock > 0 ? 'available' : 'out_of_stock',
    madeToOrder: sp.madeToOrder ?? false,
    leadTimeMinutes: sp.leadTimeMinutes,
    portion: sp.portion,
    allergens: sp.allergens,
    isFeatured: sp.featured ?? false,
    updatedAt: iso(now - 2 * DAY),
  }));

  const termsVersions: TermsVersion[] = [
    {
      id: 'terms_common',
      scope: 'common',
      versionLabel: TERMS_DOCUMENT.version,
      publishedAt: iso(now - 50 * DAY),
      body: [...TERMS_INTRO, ...TERMS_COMMON].join('\n\n'),
      isCurrent: true,
    },
    ...Object.values(TERMS_SERVICE_SECTIONS).map((section): TermsVersion => ({
      id: `terms_${section.number}`,
      scope: scopeOfSection(section.number),
      versionLabel: TERMS_DOCUMENT.version,
      publishedAt: iso(now - 50 * DAY),
      body: section.paragraphs.join('\n\n'),
      isCurrent: true,
    })),
  ];

  const { orders, payments } = seedOrders(now, products, partnerCity);

  const platform = seedPlatform(now, { users, partners, products, orders });

  return {
    schemaVersion: MOCK_SCHEMA_VERSION,
    seededAt: iso(now),
    sessionUserId: null,
    users: [...users, ...platform.clients],
    partners,
    storefronts,
    products,
    orders: [...orders, ...platform.orders],
    payments: [...payments, ...platform.payments],
    notifications: [
      {
        id: 'ntf_welcome_kin',
        userId: 'usr_client_kin',
        kind: 'system',
        title: 'Bienvenue sur Kabi Delivery',
        body: 'Données de démonstration : commandez auprès des commerces de votre ville.',
        createdAt: iso(now - DAY),
      },
    ],
    termsVersions,
    termsAcceptances,
    kycDocuments,
    vehicles,
    ...platform.collections,
    idempotency: {},
  };
}

function scopeOfSection(number: string): TermsVersion['scope'] {
  const map: Record<string, TermsVersion['scope']> = {
    '2.1': 'shop',
    '2.2': 'small_business',
    '2.3': 'restaurant',
    '2.4': 'hotel_restaurant',
    '2.5': 'pharmacy',
    '2.6': 'taxi',
    '2.7': 'bus_operator',
  };
  return map[number] ?? 'common';
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function seedOrders(now: number, products: Product[], partnerCity: Map<string, string>) {
  const product = (id: string) => {
    const p = products.find((x) => x.id === id);
    if (!p) throw new Error(`Produit de démonstration manquant : ${id}`);
    return p;
  };
  const deliveredAt = now - 3 * DAY;
  const p1 = product('prd_moambe');
  const p2 = product('prd_pondu');
  const address = {
    label: 'Maison',
    line: 'Avenue de la Justice 45, Gombe',
    cityId: 'kinshasa',
    districtId: 'kinshasa-gombe',
  };
  const delivered: Order = {
    id: 'ord_demo_001',
    reference: 'KB-100001',
    kind: 'products',
    clientId: 'usr_client_kin',
    clientName: 'Grâce Mbuyi',
    clientPhone: DEMO_ACCOUNTS.clientKinshasa,
    cityId: partnerCity.get(p1.partnerId) ?? 'kinshasa',
    items: [
      {
        id: 'itm_001',
        partnerId: p1.partnerId,
        productId: p1.id,
        name: p1.name,
        unitPrice: p1.price,
        quantity: 2,
        imageUrl: p1.imageUrl,
      },
      {
        id: 'itm_002',
        partnerId: p2.partnerId,
        productId: p2.id,
        name: p2.name,
        unitPrice: p2.price,
        quantity: 1,
        imageUrl: p2.imageUrl,
      },
    ],
    partnerOrders: [
      {
        id: 'po_demo_001',
        partnerId: p1.partnerId,
        partnerName: 'Saveurs du Fleuve',
        itemIds: ['itm_001', 'itm_002'],
        subtotal: money(p1.price.amount * 2 + p2.price.amount),
        status: 'picked_up',
        pickupAddress: {
          line: 'Avenue du Commerce 12, Gombe',
          cityId: 'kinshasa',
          districtId: 'kinshasa-gombe',
        },
        history: [
          { status: 'pending', at: iso(deliveredAt - 60 * MIN) },
          { status: 'accepted', at: iso(deliveredAt - 58 * MIN) },
          { status: 'ready', at: iso(deliveredAt - 30 * MIN) },
          { status: 'picked_up', at: iso(deliveredAt - 25 * MIN) },
        ],
      },
    ],
    subtotal: money(p1.price.amount * 2 + p2.price.amount),
    deliveryFee: money(1500),
    total: money(p1.price.amount * 2 + p2.price.amount + 1500),
    status: 'delivered',
    deliveryAddress: address,
    paymentMethod: 'mpesa',
    paymentStatus: 'success',
    deliveryPin: '4829',
    delivery: {
      id: 'dlv_demo_001',
      orderId: 'ord_demo_001',
      courierPartnerId: 'prt_kin_coursier',
      courierName: 'Moïse Kambale',
      courierPhone: DEMO_ACCOUNTS.courierKinshasa,
      stops: [
        {
          partnerOrderId: 'po_demo_001',
          address: { line: 'Avenue du Commerce 12, Gombe', cityId: 'kinshasa' },
          pickedUpAt: iso(deliveredAt - 25 * MIN),
        },
      ],
      dropoff: address,
      status: 'delivered',
      fee: money(1500),
      history: [
        { status: 'pending', at: iso(deliveredAt - 58 * MIN) },
        { status: 'accepted', at: iso(deliveredAt - 50 * MIN) },
        { status: 'picked_up', at: iso(deliveredAt - 25 * MIN) },
        { status: 'in_transit', at: iso(deliveredAt - 24 * MIN) },
        { status: 'delivered', at: iso(deliveredAt) },
      ],
    },
    history: [
      { status: 'pending', at: iso(deliveredAt - 60 * MIN) },
      { status: 'confirmed', at: iso(deliveredAt - 58 * MIN) },
      { status: 'pickup_ready', at: iso(deliveredAt - 30 * MIN) },
      { status: 'in_transit', at: iso(deliveredAt - 25 * MIN) },
      { status: 'delivered', at: iso(deliveredAt) },
    ],
    channel: 'mobile',
    createdAt: iso(deliveredAt - 60 * MIN),
    updatedAt: iso(deliveredAt),
  };
  const payment: Payment = {
    id: 'pay_demo_001',
    payable: { kind: 'order', id: delivered.id },
    userId: 'usr_client_kin',
    method: 'mpesa',
    phoneNumber: DEMO_ACCOUNTS.clientKinshasa,
    amount: delivered.total,
    status: 'success',
    transactionRef: 'DEMO-TXN-000001',
    createdAt: delivered.createdAt,
    completedAt: delivered.createdAt,
  };
  return { orders: [delivered], payments: [payment] };
}
