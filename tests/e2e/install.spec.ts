import { test, expect } from '@playwright/test';
import { useQa } from '../../lib/qa-store';

test('un identifiant inconnu ne doit jamais lancer une installation sur le premier appareil', () => {
  useQa.setState(useQa.getInitialState(), true);
  useQa.getState().startInstall('absent', 'ios-rc3');
  expect(useQa.getState().installs).toEqual([]);
});

test('une installation en lot cible uniquement les appareils compatibles sélectionnés', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('install-and-rc4').click();
  const panel = page.getByTestId('install-sheet');
  await expect(panel.getByTestId('target-ip15')).toHaveCount(0);
  await expect(panel.getByTestId('target-emu7')).toBeDisabled();
  await expect(panel.getByTestId('target-s24')).not.toBeChecked();
  await panel.getByTestId('target-px8').check();
  await panel.getByTestId('target-s24').check();
  await panel.getByRole('button', { name: 'Installer la sélection (2)' }).click();
  await expect(panel.getByTestId('install-result-px8')).toHaveText('Prêt à tester');
  await expect(panel.getByTestId('install-result-s24')).toHaveText('Prêt à tester');
});
