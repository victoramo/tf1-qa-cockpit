import { expect, test } from '@playwright/test';

test('le contexte unique suit la cible et le mode Jumeaux', async ({ page }) => {
  await page.goto('/cockpit?device=s24');
  await expect(page.getByTestId('cockpit-context')).toContainText('Galaxy');
  await page.getByRole('combobox', { name: 'Mode d’exécution' }).click();
  await page.getByRole('option', { name: 'Jumeaux' }).click();
  await expect(page.getByText(/Jumeau · .*gestes répliqués/)).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'Device jumeau' })).toBeVisible();
  await expect(page.getByText('Récap pré-lancement')).toHaveCount(0);
});
