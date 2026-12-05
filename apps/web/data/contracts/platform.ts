import type {
  AccountEvent,
  ActivityEntry,
  ActivityKind,
  AddressSnapshot,
  AdminRole,
  AuditLog,
  Booking,
  BookingStatus,
  Campaign,
  Complaint,
  ComplaintStatus,
  Conversation,
  FareEstimate,
  Id,
  IsoDateTime,
  KycDocument,
  KycDocumentType,
  Message,
  Order,
  Partner,
  PartnerActivityType,
  PartnerStatus,
  Payment,
  PaymentMethod,
  Payout,
  PlatformSettings,
  Promotion,
  QuoteRequest,
  Refund,
  Review,
  Ride,
  RideVehicleKind,
  SavedAddress,
  ServiceOffering,
  Storefront,
  TermsAcceptance,
  TermsVersion,
  User,
  Vehicle,
  Wallet,
} from '@/domain';

/* Compte */

export interface RegisterInput {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  cityId: Id;
}

export type AddressInput = Omit<SavedAddress, 'id' | 'userId'> & { id?: Id };

export interface ActivityQuery {
  kinds?: ActivityKind[];
  search?: string;
  from?: IsoDateTime;
  to?: IsoDateTime;
}

export interface AccountService {
  register(input: RegisterInput): Promise<User>;
  updateProfile(
    patch: Partial<Pick<User, 'firstName' | 'lastName' | 'email' | 'cityId' | 'avatarUrl'>>,
  ): Promise<User>;
  listAddresses(): Promise<SavedAddress[]>;
  saveAddress(input: AddressInput): Promise<SavedAddress>;
  deleteAddress(id: Id): Promise<void>;
  listWallets(): Promise<Wallet[]>;
  saveWallet(method: Wallet['method'], phoneNumber: string): Promise<Wallet>;
  setDefaultWallet(id: Id): Promise<void>;
  deleteWallet(id: Id): Promise<void>;
  listFavorites(): Promise<Storefront[]>;
  toggleFavorite(partnerId: Id): Promise<boolean>;
  listActivity(query?: ActivityQuery): Promise<ActivityEntry[]>;
  logEvent(title: string, detail: string): Promise<AccountEvent>;
}

/* Transport */

export interface CreateRideInput {
  vehicleKind: RideVehicleKind;
  pickup: AddressSnapshot;
  destination: AddressSnapshot;
  paymentMethod: PaymentMethod;
}

export interface RidesService {
  estimate(pickup: AddressSnapshot, destination: AddressSnapshot): Promise<FareEstimate[]>;
  create(input: CreateRideInput): Promise<Ride>;
  listMine(): Promise<Ride[]>;
  get(id: Id): Promise<Ride>;
  cancel(id: Id): Promise<Ride>;
  /** Conducteur : demandes ouvertes pour son type de véhicule, puis ses courses. */
  listRequests(): Promise<Ride[]>;
  listForDriver(): Promise<Ride[]>;
  accept(id: Id): Promise<Ride>;
  /** Passe à l'étape suivante : en approche, en cours, terminée. */
  advance(id: Id): Promise<Ride>;
}

/* Prestations */

export interface BookingsService {
  listOfferings(partnerId: Id): Promise<ServiceOffering[]>;
  listSlots(partnerId: Id, day: string): Promise<{ time: string; available: boolean }[]>;
  create(input: { offeringId: Id; startsAt: IsoDateTime; notes?: string }): Promise<Booking>;
  requestQuote(input: {
    partnerId: Id;
    offeringId?: Id;
    description: string;
  }): Promise<QuoteRequest>;
  listMine(): Promise<Booking[]>;
  listMyQuotes(): Promise<QuoteRequest[]>;
  listForPartner(): Promise<{ bookings: Booking[]; quotes: QuoteRequest[] }>;
  setStatus(id: Id, status: BookingStatus): Promise<Booking>;
  answerQuote(id: Id, price: number, message: string): Promise<QuoteRequest>;
}

/* Avis, messages, réclamations */

export interface EngagementService {
  createReview(input: {
    transaction: Review['transaction'];
    rating: Review['rating'];
    comment?: string;
    tags?: string[];
  }): Promise<Review>;
  listReviews(partnerId: Id): Promise<Review[]>;
  replyToReview(id: Id, reply: string): Promise<Review>;
  listConversations(): Promise<(Conversation & { lastMessage?: Message; unread: number })[]>;
  openConversation(input: {
    kind: Conversation['kind'];
    context?: Conversation['context'];
  }): Promise<Conversation>;
  listMessages(conversationId: Id): Promise<Message[]>;
  sendMessage(conversationId: Id, body: string): Promise<Message>;
  createComplaint(input: {
    subject: string;
    description: string;
    related?: Complaint['related'];
  }): Promise<Complaint>;
  listMyComplaints(): Promise<Complaint[]>;
}

/* Espace partenaire */

export interface PartnerApplication {
  activity: PartnerActivityType;
  displayName: string;
  contactName: string;
  phone: string;
  cityId: Id;
  districtId?: Id;
  address?: string;
  documents: { type: KycDocumentType; fileName: string; previewUrl?: string }[];
  vehicle?: Omit<Vehicle, 'id' | 'partnerId' | 'status'>;
  termsVersionIds: Id[];
  channel: 'mobile' | 'web';
}

export interface PartnerFile {
  partner: Partner;
  documents: KycDocument[];
  vehicles: Vehicle[];
  acceptances: TermsAcceptance[];
  storefront?: Storefront;
}

export interface SalesPoint {
  date: string;
  sales: number;
  orders: number;
}

export interface PartnerStats {
  /** Ventes par jour, du plus ancien au plus récent. */
  series: SalesPoint[];
  sales: number;
  orders: number;
  rating: number | null;
}

export interface PartnerStatement {
  reference: string;
  /** Mois au format AAAA-MM. */
  month: string;
  partnerName: string;
  sales: number;
  orders: Order[];
  rides: Ride[];
}

export interface PartnerSpaceService {
  apply(input: PartnerApplication): Promise<Partner>;
  getMyFile(): Promise<PartnerFile>;
  replaceDocument(type: KycDocumentType, fileName: string, previewUrl?: string): Promise<void>;
  updateInfo(
    patch: Partial<Pick<Partner, 'displayName' | 'address' | 'contactName' | 'openingHours'>>,
  ): Promise<Partner>;
  updateStorefront(
    patch: Partial<Pick<Storefront, 'name' | 'tagline' | 'description' | 'isPublished'>>,
  ): Promise<Storefront>;
  saveVehicle(input: Omit<Vehicle, 'id' | 'partnerId' | 'status'>): Promise<Vehicle>;
  listPromotions(): Promise<Promotion[]>;
  savePromotion(input: Omit<Promotion, 'id' | 'partnerId'>): Promise<Promotion>;
  endPromotion(id: Id): Promise<void>;
  stats(days: number): Promise<PartnerStats>;
  statement(month: string): Promise<PartnerStatement>;
  listTerms(activity: PartnerActivityType): Promise<TermsVersion[]>;
  /** Nouvelle acceptation des conditions en vigueur, après une publication par l'administration. */
  acceptTerms(channel: 'mobile' | 'web'): Promise<TermsAcceptance>;
}

/* Administration */

export interface AdminOverview {
  orders: number;
  sales: number;
  activeOrders: number;
  activeRides: number;
  pendingFiles: number;
  openComplaints: number;
  availableCouriers: number;
  clients: number;
  partners: number;
  series: SalesPoint[];
  byCity: { cityId: Id; orders: number; sales: number }[];
}

export interface AdminService {
  overview(cityId?: Id): Promise<AdminOverview>;
  listOrders(): Promise<Order[]>;
  getOrder(id: Id): Promise<Order>;
  listRides(): Promise<Ride[]>;
  listPartners(): Promise<Partner[]>;
  getPartnerFile(id: Id): Promise<PartnerFile>;
  decidePartner(id: Id, status: PartnerStatus, reason: string): Promise<Partner>;
  decideDocument(id: Id, status: KycDocument['status'], reason?: string): Promise<void>;
  assignCourier(deliveryId: Id, courierPartnerId: Id): Promise<void>;
  cancelOrder(id: Id, reason: string): Promise<void>;
  listClients(): Promise<(User & { orders: number; spent: number })[]>;
  listReviews(): Promise<Review[]>;
  setReviewHidden(id: Id, hidden: boolean): Promise<void>;
  listComplaints(): Promise<Complaint[]>;
  updateComplaint(id: Id, status: ComplaintStatus, resolution?: string): Promise<Complaint>;
  listPayments(): Promise<Payment[]>;
  listRefunds(): Promise<Refund[]>;
  decideRefund(id: Id, approve: boolean): Promise<void>;
  listPayouts(): Promise<Payout[]>;
  markPayoutPaid(id: Id): Promise<void>;
  listCampaigns(): Promise<Campaign[]>;
  sendCampaign(input: Pick<Campaign, 'title' | 'body' | 'audience' | 'cityId'>): Promise<Campaign>;
  listTerms(): Promise<TermsVersion[]>;
  listTermsAcceptances(): Promise<TermsAcceptance[]>;
  publishTerms(id: Id, versionLabel: string): Promise<TermsVersion>;
  getSettings(): Promise<PlatformSettings>;
  updateSettings(patch: Partial<PlatformSettings>): Promise<PlatformSettings>;
  listTeam(): Promise<User[]>;
  saveTeamMember(input: {
    id?: Id;
    firstName: string;
    lastName: string;
    email: string;
    roles: AdminRole[];
  }): Promise<User>;
  listAudit(): Promise<AuditLog[]>;
}
