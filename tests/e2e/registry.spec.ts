import { test, expect } from '@playwright/test';
import { useQa } from '../../lib/qa-store';
import { healthTotals, serviceInput } from '../../lib/integrations/contracts';

test('les deux vues Santé partagent le registre simulé, y compris après rechargement', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ajouter un service' }).click();
  const editor = page.getByRole('dialog', { name: 'Ajouter un service' });
  await editor.getByLabel('Nom du service').fill('CI release');
  await editor.getByLabel('Fonction').fill('Distribution de builds');
  await editor.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByTestId('service-summary')).toContainText('10 simulés');
  await page.goto('/cockpit');
  await page.getByRole('tab', { name: 'Santé du poste' }).click();
  const tile = page.getByTestId('service-tile').filter({ hasText: 'CI release' });
  await tile.getByRole('button', { name: 'Configurer CI release' }).click();
  await page.getByLabel('Service actif').uncheck();
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(tile.getByText('Désactivé', { exact: true })).toBeVisible();
  await expect(page.getByTestId('service-summary')).toContainText('9 simulés');
  await page.goto('/');
  await tile.getByRole('button', { name: 'Configurer CI release' }).click();
  await page.getByRole('button', { name: 'Supprimer le service' }).click();
  await page.getByRole('button', { name: 'Confirmer la suppression' }).click();
  await expect(tile).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ajouter un service' })).toBeFocused();
});

test('registre de démo unique : désactivation et sauvegarde sans champ secret', () => {
  useQa.setState(useQa.getInitialState(), true);
  const qa = useQa.getState;
  expect(qa().ecosystem).toHaveLength(9);
  expect(healthTotals(qa().ecosystem)).toMatchObject({ active: 9, simulated: 9 });
  const entry = { name: 'CI release', role: 'Builds', icon: 'build' as const, mode: 'simulated' as const, enabled: true, interval: 60, profile: null };
  expect(serviceInput.safeParse({ ...entry, apiKey: 'interdit' }).success).toBe(false);
  qa().saveDemoService('ci-release', entry);
  qa().saveDemoService('ci-release', { ...entry, enabled: false });
  expect(qa().ecosystem).toHaveLength(10);
  expect(healthTotals(qa().ecosystem).active).toBe(9);
  qa().removeDemoService('ci-release');
  expect(qa().ecosystem).toHaveLength(9);
});
