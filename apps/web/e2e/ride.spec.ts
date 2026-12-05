import { expect, test } from '@playwright/test';
import { DEMO, loginByPhone } from './helpers';

test('demande de course, attribution simulée puis annulation', async ({ page }) => {
  await loginByPhone(page, DEMO.clientKinshasa, '/course');
  await expect(page).toHaveURL(/\/course$/);

  await page.getByPlaceholder('Adresse ou lieu de prise en charge').fill('Gare centrale, Gombe');
  await page.getByPlaceholder('Adresse ou lieu de destination').fill('Rond-point Victoire');
  const fares = page.getByRole('radiogroup', { name: 'Véhicule' });
  await expect(fares.getByRole('radio').first()).toBeVisible();
  await fares.getByRole('radio').first().click();

  await page.getByRole('button', { name: /^Commander la course, / }).click();
  await expect(page).toHaveURL(/\/compte\/trajets\/rid_/);
  await expect(page.getByRole('heading', { name: /^Trajet / })).toBeVisible();
  await expect(page.getByText('Non attribué')).toBeVisible();
  // Le conducteur simulé accepte la demande après quelques secondes.
  await expect(page.getByText('Non attribué')).toHaveCount(0, { timeout: 30_000 });

  await page.getByRole('button', { name: 'Annuler la course' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Annuler la course' }).click();
  await expect(page.getByText('Annulée').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Annuler la course' })).toHaveCount(0);
});

test('la demande de course demande une connexion', async ({ page }) => {
  await page.goto('/course');
  await expect(page.getByText('Connectez-vous pour demander une course')).toBeVisible();
});
