/**
 * Interface de stockage clé et valeur, compatible avec AsyncStorage (mobile).
 * Le web utilise browserStorage(), les tests memoryStorage().
 */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const data = new Map(Object.entries(initial));
  return {
    async getItem(key) {
      return data.get(key) ?? null;
    },
    async setItem(key, value) {
      data.set(key, value);
    },
    async removeItem(key) {
      data.delete(key);
    },
  };
}

/** Stockage navigateur. Retombe sur la mémoire si localStorage est indisponible. */
export function browserStorage(): KeyValueStorage {
  const fallback = memoryStorage();
  const ls = typeof globalThis.localStorage === 'undefined' ? null : globalThis.localStorage;
  if (!ls) return fallback;
  return {
    async getItem(key) {
      try {
        return ls.getItem(key);
      } catch {
        return fallback.getItem(key);
      }
    },
    async setItem(key, value) {
      try {
        ls.setItem(key, value);
      } catch {
        await fallback.setItem(key, value);
      }
    },
    async removeItem(key) {
      try {
        ls.removeItem(key);
      } catch {
        await fallback.removeItem(key);
      }
    },
  };
}
