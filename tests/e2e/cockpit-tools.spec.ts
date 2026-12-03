import { expect, test } from '@playwright/test';

test('Conditions et Actions gardent leur état et rendent le focus', async ({ page }) => {
  await page.goto('/cockpit');
  const conditions = page.getByTestId('conditions-trigger');
  await conditions.click();
  await page.getByLabel('Réseau simulé').selectOption('4g');
  await page.keyboard.press('Escape');
  await expect(conditions).toBeFocused();
  await expect(conditions).toContainText('4G');
  await page.getByTestId('actions-trigger').click();
  await page.getByRole('menuitemcheckbox', { name: 'Dump Live Web' }).click();
  await expect(page.getByRole('menuitemcheckbox', { name: 'Dump Live Web' })).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('actions-menu')).toHaveCount(0);
  await page.getByTestId('actions-trigger').click();
  await expect(page.getByRole('menuitemcheckbox', { name: 'Dump Live Web' })).toBeChecked();
});
