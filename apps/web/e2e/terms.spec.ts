import { expect, test } from '@playwright/test';
import { DEMO, loginAdmin, loginByPhone } from './helpers';

test('une nouvelle version des conditions est relue et acceptée par le partenaire', async ({
  page,
}) => {
  // L'administration publie une nouvelle version des conditions communes.
  await loginAdmin(page, 'superadmin@demo.kabi');
  await page.goto('/admin/conditions');
  await page.getByRole('button', { name: 'Publier une version' }).first().click();
  const publish = page.getByRole('dialog');
  await publish.getByLabel('Numéro de version').fill('1.1');
  await publish.getByRole('button', { name: 'Publier' }).click();
  await expect(page.getByText('Nouvelle version publiée', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Se déconnecter' }).first().click();

  // Le restaurant voit le bandeau et accepte la nouvelle version.
  await loginByPhone(page, DEMO.restaurantKinshasa);
  await expect(page.getByText('Une nouvelle version des conditions a été publiée.')).toBeVisible();
  await page.getByRole('button', { name: 'Relire et accepter' }).click();
  const dialog = page.getByRole('dialog');
  const accept = dialog.getByRole('button', { name: 'Accepter les conditions' });
  await expect(accept).toBeDisabled();
  await dialog.getByRole('checkbox').check();
  await accept.click();
  await expect(page.getByText('Conditions acceptées')).toBeVisible();
  await expect(page.getByText('Une nouvelle version des conditions a été publiée.')).toHaveCount(0);
});
