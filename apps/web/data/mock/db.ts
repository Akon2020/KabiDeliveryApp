import type {
  AccountEvent,
  AppNotification,
  AuditLog,
  Booking,
  Campaign,
  Complaint,
  Conversation,
  KycDocument,
  Order,
  Partner,
  Payment,
  Payout,
  PlatformSettings,
  Product,
  Promotion,
  QuoteRequest,
  Refund,
  Review,
  Ride,
  SavedAddress,
  ServiceOffering,
  Storefront,
  TermsAcceptance,
  TermsVersion,
  User,
  Vehicle,
  Wallet,
  Message,
} from '@/domain';
import type { KeyValueStorage } from '../storage';

/**
 * Base de données simulée. DONNÉES FICTIVES : aucune personne, entreprise ou
 * document réel. Les comptes sont marqués isDemo.
 */
export interface MockDb {
  schemaVersion: number;
  seededAt: string;
  sessionUserId: string | null;
  users: User[];
  partners: Partner[];
  storefronts: Storefront[];
  products: Product[];
  orders: Order[];
  payments: Payment[];
  notifications: AppNotification[];
  termsVersions: TermsVersion[];
  termsAcceptances: TermsAcceptance[];
  kycDocuments: KycDocument[];
  vehicles: Vehicle[];
  rides: Ride[];
  offerings: ServiceOffering[];
  bookings: Booking[];
  quotes: QuoteRequest[];
  reviews: Review[];
  conversations: Conversation[];
  messages: Message[];
  complaints: Complaint[];
  auditLogs: AuditLog[];
  promotions: Promotion[];
  addresses: SavedAddress[];
  wallets: Wallet[];
  favorites: { userId: string; partnerId: string }[];
  accountEvents: AccountEvent[];
  campaigns: Campaign[];
  refunds: Refund[];
  payouts: Payout[];
  settings: PlatformSettings;
  /** Réponses déjà rendues par clé d'idempotence. */
  idempotency: Record<string, { kind: string; id: string }>;
}

/** Incrémenter à chaque changement de structure : le jeu de données est alors rechargé. */
export const MOCK_SCHEMA_VERSION = 2;
export const STORAGE_KEY = `kabi_mock_v${MOCK_SCHEMA_VERSION}_db`;

type Listener = (db: MockDb) => void;

export class MockStore {
  private db: MockDb;
  private readonly listeners = new Set<Listener>();
  private persistQueue: Promise<void> = Promise.resolve();

  private constructor(
    private readonly storage: KeyValueStorage,
    private readonly seed: () => MockDb,
    initial: MockDb,
  ) {
    this.db = initial;
  }

  /** Charge la base persistée, ou la recrée depuis le jeu de données si absente ou obsolète. */
  static async open(storage: KeyValueStorage, seed: () => MockDb): Promise<MockStore> {
    let initial: MockDb | null = null;
    const raw = await storage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as MockDb;
        if (parsed.schemaVersion === MOCK_SCHEMA_VERSION) initial = parsed;
      } catch {
        initial = null;
      }
    }
    const store = new MockStore(storage, seed, initial ?? seed());
    if (!initial) await store.persist();
    return store;
  }

  read(): Readonly<MockDb> {
    return this.db;
  }

  /** Applique une modification, persiste et prévient les abonnés. */
  async mutate<T>(fn: (db: MockDb) => T): Promise<T> {
    const draft = structuredCloneSafe(this.db);
    const result = fn(draft);
    this.db = draft;
    this.emit();
    await this.persist();
    return result;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Bouton "Réinitialiser la démo". */
  async reset(): Promise<void> {
    this.db = this.seed();
    this.emit();
    await this.persist();
  }

  private emit() {
    for (const l of this.listeners) l(this.db);
  }

  private persist(): Promise<void> {
    const snapshot = JSON.stringify(this.db);
    this.persistQueue = this.persistQueue.then(() => this.storage.setItem(STORAGE_KEY, snapshot));
    return this.persistQueue;
  }
}

function structuredCloneSafe<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}
