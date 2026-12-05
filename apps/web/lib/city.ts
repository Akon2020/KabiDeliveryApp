'use client';

import { CITIES } from '@/domain';
import { useApp } from './providers';

/** Ville choisie pour le catalogue : celle du compte, sinon le dernier choix, sinon Kinshasa. */
export function useCity() {
  const { preferences, setPreferences } = useApp();
  const cityId = CITIES.some((c) => c.id === preferences.cityId) ? preferences.cityId : 'kinshasa';
  return [cityId, (id: string) => setPreferences({ cityId: id })] as const;
}
