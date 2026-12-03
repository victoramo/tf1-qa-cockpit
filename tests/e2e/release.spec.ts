import { expect, test } from '@playwright/test';

test('de la fiche Android RC4 au verdict de sa campagne, sans installation implicite', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('release-and-rc4').click();
  const sheet = page.getByRole('dialog', { name: /4\.62\.0-rc4/ });
  await expect(sheet.getByText('TFP-4884', { exact: true })).toBeVisible();
  await sheet.getByLabel('Cible du cockpit').selectOption('px8');
  await sheet.getByRole('link', { name: 'Ouvrir le cockpit' }).click();
  await expect(page).toHaveURL(/campaign=TFP-EX-1204/);
  await expect(page.getByTestId('device-trigger')).toHaveAccessibleName(/Pixel 8/);
  await page.keyboard.press('v');
  await expect(page.getByRole('region', { name: 'Verdict à confirmer' }).locator('pre')).toContainText('TFP-EX-1204');
  await page.getByRole('tab', { name: 'Rapport PO' }).click();
  const ready = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger .pdf' }).click();
  expect((await ready).suggestedFilename()).toBe('rapport-qa-TFP-EX-1204.pdf');
});

test('un lien incompatible ne présente pas le miroir du premier appareil', async ({ page }) => {
  await page.goto('/cockpit?device=ip15&build=and-rc4&campaign=TFP-EX-1204');
  await expect(page.getByTestId('invalid-session')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Miroir du device' })).toHaveCount(0);
});
