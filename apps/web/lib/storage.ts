import type { KeyValueStorage } from '@/data';

/** Stockage du navigateur pour la couche de données (guide du projet, section G.7). */
export const browserStorage: KeyValueStorage = {
  async getItem(key) {
    return typeof window === 'undefined' ? null : window.localStorage.getItem(key);
  },
  async setItem(key, value) {
    window.localStorage.setItem(key, value);
  },
  async removeItem(key) {
    window.localStorage.removeItem(key);
  },
};
