import { expect, test } from '@playwright/test';

test('le miroir gagne la largeur des panneaux ; 1 révèle même un onglet Data déjà actif', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/cockpit');
  const prep = page.getByTestId('preparation-toggle'), inspect = page.getByTestId('inspector-toggle');
  const mirror = page.getByRole('region', { name: 'Miroir du device' });
  await expect(prep).toHaveAttribute('aria-expanded','false');
  await expect(inspect).toHaveAttribute('aria-expanded','false');
  await expect(page.getByRole('complementary', { name: 'Inspecteur' })).toHaveCount(0);
  const wide = (await mirror.boundingBox())!.width;
  await prep.click();
  await page.keyboard.press('1');
  await expect(inspect).toHaveAttribute('aria-expanded','true');
  expect((await mirror.boundingBox())!.width).toBeLessThan(wide - 300);
  await prep.click(); await inspect.click(); await page.keyboard.press('1');
  await expect(inspect).toHaveAttribute('aria-expanded','true');
});

test('sur écran étroit, session accessible et aucun défilement horizontal', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/cockpit');
  const session = page.getByTestId('session-trigger');
  await session.click();
  await expect(page.getByRole('combobox', { name: 'Compte de test' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(session).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
