import { expect, test } from '@playwright/test';

test('les hits simulés gardent le défaut de marquage volontaire', async ({ page }) => {
  await page.goto('/cockpit');
  await expect(page.locator('header').getByText(/^\d{2}:\d{2}:\d{2}$/)).toHaveCount(1);
  await page.keyboard.press('2');
  const panel = page.getByRole('complementary', { name: 'Inspecteur', exact: true });
  await expect(panel.getByText('manque : page_name', { exact: true }).first()).toBeVisible();
  await page.keyboard.press('3');
  await expect(panel.getByText('ad_request', { exact: true }).first()).toBeVisible();
});
