import { normalizeRdcPhone, type Session, type User } from '@kabi/core';
import type { AuthService } from '../../contracts';
import { AppError } from '../../errors';
import { DEMO_ADMIN_PASSWORD, DEMO_OTP } from '../seed';
import { simulateNetwork, type MockRuntime } from '../runtime';

const SESSION_DAYS = 30;

function sessionFor(user: User, rt: MockRuntime): Session {
  return {
    user,
    accessToken: `demo-token-${user.id}`,
    expiresAt: new Date(rt.now() + SESSION_DAYS * 86_400_000).toISOString(),
  };
}

/** Authentification simulée. Aucun SMS n'est envoyé : le code de démonstration est retourné. */
export function createMockAuthService(rt: MockRuntime): AuthService {
  return {
    async requestOtp(rawPhone) {
      await simulateNetwork(rt);
      const phone = normalizeRdcPhone(rawPhone);
      if (!phone) {
        throw new AppError('validation_error', 'Numéro de téléphone invalide.', {
          fieldErrors: { phone: ['Numéro de téléphone invalide.'] },
        });
      }
      const exists = rt.store.read().users.some((u) => u.phone === phone);
      if (!exists) {
        throw new AppError('not_found', "Aucun compte n'est associé à ce numéro.");
      }
      return { phone, demoCode: DEMO_OTP, resendAvailableInSeconds: 30 };
    },

    async verifyOtp(rawPhone, code) {
      await simulateNetwork(rt);
      const phone = normalizeRdcPhone(rawPhone);
      const user = rt.store.read().users.find((u) => u.phone === phone);
      if (!user) throw new AppError('not_found', "Aucun compte n'est associé à ce numéro.");
      if (code !== DEMO_OTP) {
        throw new AppError('validation_error', 'Code incorrect.', {
          fieldErrors: { code: ['Code incorrect.'] },
        });
      }
      await rt.store.mutate((db) => {
        db.sessionUserId = user.id;
      });
      return sessionFor(user, rt);
    },

    async adminLogin(email, password) {
      await simulateNetwork(rt);
      const user = rt.store
        .read()
        .users.find(
          (u) => u.role === 'admin' && u.email?.toLowerCase() === email.trim().toLowerCase(),
        );
      if (!user || password !== DEMO_ADMIN_PASSWORD) {
        throw new AppError('unauthorized', 'Adresse e-mail ou mot de passe incorrect.');
      }
      await rt.store.mutate((db) => {
        db.sessionUserId = user.id;
      });
      return sessionFor(user, rt);
    },

    async getSession() {
      const db = rt.store.read();
      const user = db.users.find((u) => u.id === db.sessionUserId);
      return user ? sessionFor(user, rt) : null;
    },

    async logout() {
      await rt.store.mutate((db) => {
        db.sessionUserId = null;
      });
    },
  };
}
