import { expect, type Page } from '@playwright/test';

/** Comptes fictifs du jeu de démonstration (guide du projet, section G.9). */
export const DEMO = {
  otp: '1234',
  clientKinshasa: '+243810000001',
  restaurantKinshasa: '+243810000101',
} as const;

/** Connexion par téléphone et code OTP fictif. */
export async function loginByPhone(page: Page, phone: string, next?: string) {
  await page.goto(next ? `/connexion?suite=${encodeURIComponent(next)}` : '/connexion');
  await page.getByLabel('Numéro de téléphone').fill(phone);
  await page.getByRole('button', { name: 'Recevoir un code' }).click();
  await page.getByLabel('Code reçu par SMS').fill(DEMO.otp);
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page).not.toHaveURL(/\/connexion/);
}

/** Connexion d'un membre de l'équipe interne par le compte de démonstration de son rôle. */
export async function loginAdmin(page: Page, email: string) {
  await page.goto('/admin/connexion');
  await page.getByRole('button', { name: email }).click();
  await page.getByRole('button', { name: 'Se connecter' }).click();
  await expect(page).toHaveURL(/\/admin$/);
}
