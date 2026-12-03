import { expect, test } from '@playwright/test';

test('les filtres combinés restent actifs après fermeture', async ({ page }) => {
  await page.goto('/cockpit');
  await page.getByTestId('inspector-toggle').click();
  const toggle = page.getByTestId('filters-trigger');
  await toggle.click();
  await page.getByRole('checkbox', { name: 'Nos hits uniquement' }).check();
  await page.getByRole('checkbox', { name: 'Tiers', exact: true }).uncheck();
  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAccessibleName('Filtres (2)');
  await page.getByRole('textbox', { name: 'Rechercher dans les hits' }).fill('absent-xyz');
  await expect(page.getByText('Aucun hit ne correspond aux filtres.')).toBeVisible();
});
