import type {
  AddressSnapshot,
  AppNotification,
  Id,
  Money,
  Order,
  OrderStatus,
  PageParams,
  Paginated,
  ParcelDetails,
  Partner,
  PartnerOrderStatus,
  Payment,
  PaymentMethod,
  Product,
  ProductStatus,
  Sector,
  Session,
  Storefront,
  Delivery,
} from '@/domain';
import type {
  AccountService,
  AdminService,
  BookingsService,
  EngagementService,
  PartnerSpaceService,
  RidesService,
} from './platform';

export * from './platform';

/**
 * Contrats de services. Les implémentations mock et API respectent ces signatures.
 * Les opérations API correspondantes sont des propositions à valider avec le backend
 * (voir docs/api-hypotheses.md).
 */

export interface WriteOptions {
  /** Clé d'idempotence (en-tête Idempotency-Key côté API). */
  idempotencyKey?: string;
}

/* Authentification */

export interface OtpRequestResult {
  phone: string;
  /** Code affiché en mode démonstration uniquement. Toujours absent en mode API. */
  demoCode?: string;
  resendAvailableInSeconds: number;
}

export interface AuthService {
  requestOtp(phone: string): Promise<OtpRequestResult>;
  verifyOtp(phone: string, code: string): Promise<Session>;
  adminLogin(email: string, password: string): Promise<Session>;
  getSession(): Promise<Session | null>;
  logout(): Promise<void>;
}

/* Catalogue */

export interface StorefrontQuery extends PageParams {
  cityId?: Id;
  districtId?: Id;
  sector?: Sector;
  search?: string;
}

export interface ProductQuery extends PageParams {
  partnerId?: Id;
  cityId?: Id;
  sector?: Sector;
  search?: string;
  status?: ProductStatus;
  ordering?: 'recommended' | 'price_asc' | 'price_desc' | 'name';
}

export interface ProductDraft {
  name: string;
  description: string;
  category: string;
  sector: Sector;
  price: number;
  stock: number;
  madeToOrder: boolean;
  leadTimeMinutes?: number;
  imageUrl?: string;
  portion?: string;
  allergens?: string[];
}

export interface CatalogService {
  listStorefronts(query?: StorefrontQuery): Promise<Paginated<Storefront>>;
  getStorefront(slug: string): Promise<Storefront>;
  listProducts(query?: ProductQuery): Promise<Paginated<Product>>;
  getProduct(id: Id): Promise<Product>;
  /** Partenaire : bouton Ajouter. */
  createProduct(partnerId: Id, draft: ProductDraft): Promise<Product>;
  updateProduct(id: Id, patch: Partial<ProductDraft>): Promise<Product>;
  /** Partenaire : bouton Retirer. */
  withdrawProduct(id: Id): Promise<Product>;
  /** Partenaire : remise en ligne après vérification du stock. */
  publishProduct(id: Id): Promise<Product>;
  setStock(id: Id, stock: number): Promise<Product>;
}

/* Commandes */

export interface CartLine {
  productId: Id;
  variantId?: Id;
  quantity: number;
}

export interface OrderEstimate {
  subtotal: Money;
  deliveryFee: Money;
  total: Money;
  pickupCount: number;
  /** Vrai tant que les montants viennent du mock et non du serveur. */
  isEstimate: boolean;
}

export interface CreateOrderInput {
  lines: CartLine[];
  deliveryAddress: AddressSnapshot;
  paymentMethod: PaymentMethod;
  notes?: string;
  channel: 'mobile' | 'web';
}

export interface CreateParcelInput {
  parcel: Omit<ParcelDetails, 'senderName' | 'senderPhone'>;
  dropoff: AddressSnapshot;
  paymentMethod: PaymentMethod;
  notes?: string;
  channel: 'mobile' | 'web';
}

export interface OrderQuery extends PageParams {
  status?: OrderStatus | 'active' | 'past';
}

export interface PartnerOrderQuery extends PageParams {
  status?: PartnerOrderStatus | 'open';
}

export interface OrdersService {
  estimate(lines: CartLine[]): Promise<OrderEstimate>;
  create(input: CreateOrderInput, options?: WriteOptions): Promise<Order>;
  createParcel(input: CreateParcelInput, options?: WriteOptions): Promise<Order>;
  listMine(query?: OrderQuery): Promise<Paginated<Order>>;
  get(id: Id): Promise<Order>;
  cancel(id: Id, options?: WriteOptions): Promise<Order>;

  /* Partenaire commerçant */
  listForPartner(partnerId: Id, query?: PartnerOrderQuery): Promise<Paginated<Order>>;
  acceptPartnerOrder(
    partnerOrderId: Id,
    input: { readyInMinutes: number },
    options?: WriteOptions,
  ): Promise<Order>;
  rejectPartnerOrder(partnerOrderId: Id, reason: string, options?: WriteOptions): Promise<Order>;
  startPreparation(partnerOrderId: Id, options?: WriteOptions): Promise<Order>;
  markReady(partnerOrderId: Id, options?: WriteOptions): Promise<Order>;

  /* Coursier */
  listAvailableDeliveries(cityId: Id): Promise<Delivery[]>;
  listCourierDeliveries(courierPartnerId: Id): Promise<Delivery[]>;
  acceptDelivery(deliveryId: Id, courierPartnerId: Id, options?: WriteOptions): Promise<Order>;
  confirmPickup(deliveryId: Id, options?: WriteOptions): Promise<Order>;
  completeDelivery(
    deliveryId: Id,
    input: { pin: string; proofPhotoUrl?: string },
    options?: WriteOptions,
  ): Promise<Order>;
}

/* Paiements */

export interface PaymentsService {
  /** Paiement mobile money : crée le paiement puis attend la réponse simulée de l'opérateur. */
  payOrder(orderId: Id, input: { phoneNumber?: string }, options?: WriteOptions): Promise<Payment>;
  get(id: Id): Promise<Payment>;
  listMine(query?: PageParams): Promise<Paginated<Payment>>;
}

/* Partenaires */

export interface PartnerQuery extends PageParams {
  status?: Partner['status'];
  cityId?: Id;
  search?: string;
}

export interface PartnersService {
  get(id: Id): Promise<Partner>;
  list(query?: PartnerQuery): Promise<Paginated<Partner>>;
  setAvailability(id: Id, isAvailable: boolean): Promise<Partner>;
  setPaused(id: Id, isPaused: boolean): Promise<Partner>;
}

/* Notifications */

export interface NotificationsService {
  listMine(query?: PageParams): Promise<Paginated<AppNotification>>;
  markRead(id: Id): Promise<void>;
  markAllRead(): Promise<void>;
}

export interface Services {
  auth: AuthService;
  catalog: CatalogService;
  orders: OrdersService;
  payments: PaymentsService;
  partners: PartnersService;
  notifications: NotificationsService;
  account: AccountService;
  rides: RidesService;
  bookings: BookingsService;
  engagement: EngagementService;
  partnerSpace: PartnerSpaceService;
  admin: AdminService;
}
