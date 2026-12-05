import { expect, test, type Page } from '@playwright/test';
import { DEMO, loginByPhone } from './helpers';

async function fillCart(page: Page) {
  await page.goto('/p/saveurs-du-fleuve');
  await page.getByRole('button', { name: 'Ajouter', exact: true }).first().click();
  await page.goto('/panier');
  await expect(page.getByRole('heading', { name: 'Panier et paiement' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await loginByPhone(page, DEMO.clientKinshasa);
});

test('commande payée en espèces, transmise au commerce puis acceptée', async ({ page }) => {
  await fillCart(page);
  await page.getByRole('radio', { name: 'Espèces' }).click();
  await page.getByRole('button', { name: /^Commander, / }).click();

  await expect(page).toHaveURL(/\/compte\/commandes\/ord_[^?]+\?confirmee=1/);
  await expect(page.getByText('Commande envoyée.')).toBeVisible();
  // Le commerce simulé accepte la commande après quelques secondes.
  await expect(page.getByText('Confirmée').first()).toBeVisible({ timeout: 45_000 });
});

test('commande payée par mobile money, transmise après confirmation du paiement', async ({
  page,
}) => {
  await fillCart(page);
  await page.getByRole('radio', { name: 'M-Pesa' }).click();
  await page.getByRole('button', { name: /^Payer et commander, / }).click();

  await expect(page).toHaveURL(/\/paiement\/ord_/);
  await expect(page.getByText('Confirmez sur votre téléphone')).toBeVisible();
  await expect(page).toHaveURL(/\/compte\/commandes\/ord_[^?]+\?confirmee=1/, {
    timeout: 30_000,
  });
  await expect(page.getByText('Commande envoyée.')).toBeVisible();
});

test('le panier vide propose de découvrir les commerces', async ({ page }) => {
  await page.goto('/panier');
  await expect(page.getByText('Votre panier est vide')).toBeVisible();
});
