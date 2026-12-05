import { expect, test } from '@playwright/test';
import { DEMO, loginByPhone } from './helpers';

test('un client se connecte avec son numéro et le code OTP', async ({ page }) => {
  await loginByPhone(page, DEMO.clientKinshasa);
  await expect(page).toHaveURL(/\/compte$/);
});

test('un partenaire arrive dans son espace', async ({ page }) => {
  await loginByPhone(page, DEMO.restaurantKinshasa);
  await expect(page).toHaveURL(/\/partenaire$/);
  await expect(page.getByRole('button', { name: 'Se déconnecter' }).first()).toBeVisible();
});

test('un code erroné est refusé', async ({ page }) => {
  await page.goto('/connexion');
  await page.getByLabel('Numéro de téléphone').fill(DEMO.clientKinshasa);
  await page.getByRole('button', { name: 'Recevoir un code' }).click();
  await page.getByLabel('Code reçu par SMS').fill('9999');
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page).toHaveURL(/\/connexion/);
  await expect(page.getByText('Code incorrect.').first()).toBeVisible();
});

test("l'espace client renvoie vers la connexion sans session", async ({ page }) => {
  await page.goto('/compte/commandes');
  await expect(page).toHaveURL(/\/connexion\?suite=%2Fcompte%2Fcommandes/);
});
