import { expect, test } from '@playwright/test';
import { loginAdmin } from './helpers';

test("le rôle Finance n'accède pas à l'équipe interne", async ({ page }) => {
  await loginAdmin(page, 'finance@demo.kabi');
  await page.goto('/admin/equipe');
  await expect(page.getByText('Accès refusé').first()).toBeVisible();
});

test('la conformité KYC approuve un dossier en attente', async ({ page }) => {
  await loginAdmin(page, 'kyc@demo.kabi');
  await page.goto('/admin/kyc');
  await page.getByRole('row', { name: /Chez Mama Nkoyi/ }).click();
  await expect(page.getByRole('heading', { name: 'Chez Mama Nkoyi' })).toBeVisible();

  await page.getByRole('button', { name: 'Approuver et activer' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmer' }).click();
  await expect(page.getByText('Décision enregistrée')).toBeVisible();
  await expect(page.getByText('Actif').first()).toBeVisible();
});
