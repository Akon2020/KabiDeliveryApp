import type { User } from '@/domain';

/** Page d'accueil de l'espace d'un utilisateur connecté. */
export const homeOf = (user: User) =>
  user.role === 'admin' ? '/admin' : user.role === 'partner' ? '/partenaire' : '/compte';
