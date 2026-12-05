import { resolveConfig, type DataConfig, type DataConfigInput } from './config';
import type { Services } from './contracts';
import { AppError } from './errors';
import { MockStore, type MockDb } from './mock/db';
import { buildSeed } from './mock/seed';
import { createMockAccountService } from './mock/services/account';
import { createMockAdminService } from './mock/services/admin';
import { createMockAuthService } from './mock/services/auth';
import { createMockCatalogService } from './mock/services/catalog';
import { createMockEngagementService } from './mock/services/engagement';
import { createMockBookingsService, createMockRidesService } from './mock/services/mobility';
import { createMockOrdersService } from './mock/services/orders';
import {
  createMockNotificationsService,
  createMockPartnersService,
  createMockPaymentsService,
} from './mock/services/others';
import { createMockPartnerSpaceService } from './mock/services/partner-space';
import { Simulator } from './mock/simulator';
import type { MockRuntime } from './mock/runtime';
import type { KeyValueStorage } from './storage';

export * from './contracts';
export * from './config';
export * from './errors';
export * from './storage';
export { createHttpClient, toCamel, toSnake, type HttpClient } from './api/http';
export { MockStore, MOCK_SCHEMA_VERSION, STORAGE_KEY, type MockDb } from './mock/db';
export { buildSeed, DEMO_ACCOUNTS, DEMO_ADMIN_PASSWORD, DEMO_OTP } from './mock/seed';
export { DEMO_PRICING } from './mock/order-logic';
export { DEMO_FAILING_PHONE_SUFFIX } from './mock/services/others';
export { Simulator } from './mock/simulator';

export interface DataLayer {
  services: Services;
  config: DataConfig;
  /** Présent en mode mock uniquement. */
  mock?: {
    store: MockStore;
    simulator: Simulator;
    /** Bouton "Réinitialiser la démo". */
    reset: () => Promise<void>;
    subscribe: (listener: (db: MockDb) => void) => () => void;
  };
}

export interface CreateDataLayerOptions {
  storage: KeyValueStorage;
  config?: DataConfigInput;
  now?: () => number;
  random?: () => number;
}

/**
 * Point d'entrée unique de la couche de données de l'application mobile.
 * En mode "api", aucune implémentation n'existe encore : l'API Django n'est pas disponible.
 */
export async function createDataLayer(options: CreateDataLayerOptions): Promise<DataLayer> {
  const config = resolveConfig(options.config);
  if (config.source === 'api') {
    throw new AppError(
      'not_available',
      "Le mode API n'est pas encore disponible : aucun backend n'est connecté.",
    );
  }
  const now = options.now ?? Date.now;
  const store = await MockStore.open(options.storage, () => buildSeed(now()));
  const rt: MockRuntime = { store, config, now, random: options.random ?? Math.random };
  const simulator = new Simulator(rt);
  return {
    config,
    services: {
      auth: createMockAuthService(rt),
      catalog: createMockCatalogService(rt),
      orders: createMockOrdersService(rt),
      payments: createMockPaymentsService(rt),
      partners: createMockPartnersService(rt),
      notifications: createMockNotificationsService(rt),
      account: createMockAccountService(rt),
      rides: createMockRidesService(rt),
      bookings: createMockBookingsService(rt),
      engagement: createMockEngagementService(rt),
      partnerSpace: createMockPartnerSpaceService(rt),
      admin: createMockAdminService(rt),
    },
    mock: {
      store,
      simulator,
      reset: () => store.reset(),
      subscribe: (listener) => store.subscribe(listener),
    },
  };
}
