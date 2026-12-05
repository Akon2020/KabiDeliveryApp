import type { AdminRole, User } from './types';

/**
 * Matrice de permissions centralisée.
 * Simule l'expérience utilisateur côté frontend. Ce n'est pas une sécurité :
 * le backend Django devra appliquer les contrôles correspondants.
 */
export type Permission =
  // Client
  | 'client.order'
  | 'client.ride'
  | 'client.booking'
  | 'client.review'
  // Partenaire
  | 'partner.dashboard'
  | 'partner.catalog.manage'
  | 'partner.orders.respond'
  | 'partner.missions.respond'
  | 'partner.storefront.manage'
  | 'partner.statements.view'
  // Administration
  | 'admin.dashboard'
  | 'admin.operations.view'
  | 'admin.operations.manage'
  | 'admin.kyc.view'
  | 'admin.kyc.decide'
  | 'admin.partners.view'
  | 'admin.partners.suspend'
  | 'admin.finance.view'
  | 'admin.finance.export'
  | 'admin.complaints.view'
  | 'admin.complaints.manage'
  | 'admin.settings.manage'
  | 'admin.terms.publish'
  | 'admin.users.manage'
  | 'admin.audit.view';

const CLIENT_PERMISSIONS: Permission[] = [
  'client.order',
  'client.ride',
  'client.booking',
  'client.review',
];

const PARTNER_PERMISSIONS: Permission[] = [
  'partner.dashboard',
  'partner.catalog.manage',
  'partner.orders.respond',
  'partner.missions.respond',
  'partner.storefront.manage',
  'partner.statements.view',
];

/** Matrice validée le 2026-12-04 (rapport d'analyse, section D.3). */
export const ADMIN_ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  super_admin: [
    'admin.dashboard',
    'admin.operations.view',
    'admin.operations.manage',
    'admin.kyc.view',
    'admin.kyc.decide',
    'admin.partners.view',
    'admin.partners.suspend',
    'admin.finance.view',
    'admin.finance.export',
    'admin.complaints.view',
    'admin.complaints.manage',
    'admin.settings.manage',
    'admin.terms.publish',
    'admin.users.manage',
    'admin.audit.view',
  ],
  operations: [
    'admin.dashboard',
    'admin.operations.view',
    'admin.operations.manage',
    'admin.kyc.view',
    'admin.partners.view',
    'admin.complaints.view',
    'admin.complaints.manage',
  ],
  kyc: [
    'admin.dashboard',
    'admin.operations.view',
    'admin.kyc.view',
    'admin.kyc.decide',
    'admin.partners.view',
  ],
  finance: [
    'admin.dashboard',
    'admin.operations.view',
    'admin.kyc.view',
    'admin.partners.view',
    'admin.finance.view',
    'admin.finance.export',
    'admin.complaints.view',
  ],
  support: [
    'admin.dashboard',
    'admin.operations.view',
    'admin.operations.manage',
    'admin.kyc.view',
    'admin.partners.view',
    'admin.complaints.view',
    'admin.complaints.manage',
  ],
};

type PermissionSubject = Pick<User, 'role' | 'adminRoles'> & { partnerId?: string };

export function permissionsOf(user: PermissionSubject): Set<Permission> {
  // Un client peut ajouter une activité de partenaire depuis son profil.
  if (user.role === 'client') {
    return new Set([...CLIENT_PERMISSIONS, ...(user.partnerId ? PARTNER_PERMISSIONS : [])]);
  }
  if (user.role === 'partner') return new Set(PARTNER_PERMISSIONS);
  const set = new Set<Permission>();
  for (const role of user.adminRoles ?? []) {
    for (const p of ADMIN_ROLE_PERMISSIONS[role]) set.add(p);
  }
  return set;
}

export function can(user: PermissionSubject | null | undefined, permission: Permission): boolean {
  if (!user) return false;
  return permissionsOf(user).has(permission);
}

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super administrateur',
  operations: 'Opérations',
  kyc: 'Conformité KYC',
  finance: 'Finance',
  support: 'Support',
};
