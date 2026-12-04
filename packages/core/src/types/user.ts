import type { AddressSnapshot, Id, IsoDateTime } from './common';

/** Les trois profils d'accès de la plateforme. */
export type UserRole = 'client' | 'partner' | 'admin';

/** Rôles internes de l'administration (validés le 2026-12-04). */
export type AdminRole = 'super_admin' | 'operations' | 'kyc' | 'finance' | 'support';

export interface User {
  id: Id;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  email?: string;
  cityId?: Id;
  avatarUrl?: string;
  /** Renseigné pour un profil partenaire. */
  partnerId?: Id;
  /** Renseigné pour un profil administrateur. */
  adminRoles?: AdminRole[];
  /** Vrai pour les comptes de démonstration. */
  isDemo: boolean;
  createdAt: IsoDateTime;
}

export interface SavedAddress extends AddressSnapshot {
  id: Id;
  userId: Id;
  kind: 'home' | 'work' | 'other';
  isDefault: boolean;
}

export interface Session {
  user: User;
  /** Jeton fictif en mode mock. Jeton JWT quand l'API sera branchée. */
  accessToken: string;
  expiresAt: IsoDateTime;
}
