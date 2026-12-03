import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test('le Rapport PO reste téléchargeable en PDF', async ({ page }) => {
  await page.goto('/cockpit');
  await expect(page.locator('header').getByText(/^\d{2}:\d{2}:\d{2}$/)).toHaveCount(1);
  await page.getByRole('tab', { name: 'Rapport PO' }).click();
  const ready = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Télécharger .pdf' }).click();
  const download = await ready;
  expect(download.suggestedFilename()).toMatch(/.pdf$/);
  const file = await download.path();
  expect((await readFile(file!)).subarray(0, 5).toString()).toBe('%PDF-');
});
