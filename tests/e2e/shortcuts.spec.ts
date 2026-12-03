import { expect, test } from '@playwright/test';

test('commandes et aide : ouverture au clavier, fermeture par Échap', async ({ page }) => {
  await page.goto('/cockpit');
  await expect(page.locator('header').getByText(/^\d{2}:\d{2}:\d{2}$/)).toHaveCount(1);
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('textbox', { name: 'Commande' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Raccourcis clavier' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('raccourcis miroir, conditions, capture et anomalie', async ({ page }) => {
  await page.goto('/cockpit');
  await expect(page.locator('header time')).toHaveText(/^\d{2}:\d{2}:\d{2}$/);
  const conditions = page.getByTestId('conditions-trigger');
  await page.keyboard.press('r'); await page.keyboard.press('n');
  await expect(conditions).toContainText('4G · Paysage');
  await page.keyboard.press('o');
  await expect(conditions).toContainText('Hors ligne');
  await page.keyboard.press('o');
  await page.getByRole('button', { name: 'Regarder', exact: true }).click();
  await conditions.click(); await page.keyboard.press('Escape');
  await expect(conditions).toBeFocused();
  const controls = page.getByRole('group', { name: 'Commandes du miroir' });
  await expect(page.getByRole('button', { name: 'Lancer la lecture' })).toBeVisible();
  await page.locator('.stage-bg').click({ position: { x: 5, y: 8 } });
  await page.keyboard.press('Space');
  await expect(controls.getByRole('button', { name: /Pause/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Regarder', exact: true })).toBeVisible();
  await page.keyboard.press('1'); await page.keyboard.press('p');
  await expect(page.getByRole('button', { name: /Reprendre/ })).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('c');
  await expect(page.getByText(/Aucun hit capturé/)).toBeVisible();
  await page.keyboard.press('a');
  await expect(page.getByText('Brouillon non envoyé')).toBeVisible();
});
