import type { PageParams, Paginated } from '@kabi/core';
import type { DataConfig } from '../config';
import { AppError } from '../errors';
import type { MockDb, MockStore } from './db';

export interface MockRuntime {
  store: MockStore;
  config: DataConfig;
  /** Horloge injectable pour les tests. */
  now: () => number;
  random: () => number;
}

export function nowIso(rt: MockRuntime): string {
  return new Date(rt.now()).toISOString();
}

let sequence = 0;

export function newId(prefix: string, rt: MockRuntime): string {
  sequence = (sequence + 1) % 1_000_000;
  const time = rt.now().toString(36);
  const rand = Math.floor(rt.random() * 36 ** 4)
    .toString(36)
    .padStart(4, '0');
  return `${prefix}_${time}${sequence.toString(36)}${rand}`;
}

export function newReference(prefix: string, rt: MockRuntime): string {
  return `${prefix}-${rt.now().toString().slice(-6)}${Math.floor(rt.random() * 10)}`;
}

/** Latence et erreurs simulées pour chaque appel de service mock. */
export async function simulateNetwork(rt: MockRuntime): Promise<void> {
  const { min, max } = rt.config.latency;
  const wait = max <= 0 ? 0 : min + rt.random() * Math.max(0, max - min);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  if (rt.config.errorRate > 0 && rt.random() < rt.config.errorRate) {
    throw new AppError(
      'network_error',
      'Connexion impossible. Vérifiez votre réseau et réessayez.',
    );
  }
}

export function paginate<T>(items: T[], params: PageParams = {}): Paginated<T> {
  const pageSize = Math.max(1, Math.min(params.pageSize ?? 20, 100));
  const page = Math.max(1, params.page ?? 1);
  const start = (page - 1) * pageSize;
  const results = items.slice(start, start + pageSize);
  return {
    count: items.length,
    next: start + pageSize < items.length ? page + 1 : null,
    previous: page > 1 ? page - 1 : null,
    results,
  };
}

export function requireSessionUser(db: Readonly<MockDb>) {
  const user = db.users.find((u) => u.id === db.sessionUserId);
  if (!user) throw new AppError('unauthorized', 'Votre session a expiré. Reconnectez-vous.');
  return user;
}

/** Retourne l'identifiant déjà produit pour une clé d'idempotence, si elle a servi. */
export function idempotentHit(db: Readonly<MockDb>, key: string | undefined, kind: string) {
  if (!key) return null;
  const hit = db.idempotency[key];
  if (hit && hit.kind !== kind) {
    throw new AppError('conflict', "Clé d'idempotence déjà utilisée pour une autre opération.");
  }
  return hit?.id ?? null;
}

export function normalizeText(value: string): string {
  return value.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
