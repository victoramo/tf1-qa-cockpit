import { test, expect } from '@playwright/test';

test('Studio graphite : scène unie et changement de thème partagé', async ({ page }) => {
  await page.goto('/cockpit');
  const stage = page.locator('.stage-bg');
  await expect(stage).toHaveCSS('background-color', 'rgb(32, 32, 35)');
  await expect(stage).toHaveCSS('background-image', 'none');
  await page.getByRole('button', { name: 'Passer au thème clair' }).click();
  await expect(stage).toHaveCSS('background-color', 'rgb(237, 235, 230)');
  await page.goto('/');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(247, 246, 243)');
});
