export type DataSource = 'mock' | 'api';

export interface SimulatorDelays {
  /** Délai avant qu'un partenaire simulé accepte une demande. */
  partnerAcceptMs: number;
  /** Délai entre acceptation et début de préparation. */
  preparationStartMs: number;
  /** Durée de préparation simulée. */
  preparationMs: number;
  /** Délai avant l'affectation d'un coursier simulé. */
  courierAssignMs: number;
  /** Délai entre affectation et récupération des colis. */
  pickupMs: number;
  /** Durée du trajet de livraison simulé. */
  deliveryMs: number;
}

export interface DataConfig {
  source: DataSource;
  /** Latence simulée des appels mock, en millisecondes. */
  latency: { min: number; max: number };
  /** Probabilité (0 à 1) qu'un appel mock échoue avec une erreur réseau. */
  errorRate: number;
  simulator: {
    enabled: boolean;
    /** Les partenaires simulés répondent seuls aux demandes. */
    actAsPartners: boolean;
    /** Les coursiers simulés prennent en charge les livraisons. */
    actAsCouriers: boolean;
    delays: SimulatorDelays;
  };
  api: {
    baseUrl: string;
  };
}

/** Valeurs de démonstration, sans lien avec les délais contractuels à compléter. */
export const DEMO_DELAYS: SimulatorDelays = {
  partnerAcceptMs: 8_000,
  preparationStartMs: 4_000,
  preparationMs: 12_000,
  courierAssignMs: 6_000,
  pickupMs: 10_000,
  deliveryMs: 15_000,
};

export const DEFAULT_CONFIG: DataConfig = {
  source: 'mock',
  latency: { min: 300, max: 800 },
  errorRate: 0,
  simulator: {
    enabled: true,
    actAsPartners: true,
    actAsCouriers: true,
    delays: DEMO_DELAYS,
  },
  api: { baseUrl: '' },
};

export function resolveConfig(partial: Partial<DataConfig> = {}): DataConfig {
  return {
    ...DEFAULT_CONFIG,
    ...partial,
    latency: { ...DEFAULT_CONFIG.latency, ...partial.latency },
    simulator: {
      ...DEFAULT_CONFIG.simulator,
      ...partial.simulator,
      delays: { ...DEFAULT_CONFIG.simulator.delays, ...partial.simulator?.delays },
    },
    api: { ...DEFAULT_CONFIG.api, ...partial.api },
  };
}
