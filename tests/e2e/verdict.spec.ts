import { expect, test } from '@playwright/test';
import { useQa } from '../../lib/qa-store';

test('un aperçu obsolète ne peut pas confirmer le nouveau brouillon', async () => {
  useQa.setState(useQa.getInitialState(), true);
  const qa = useQa.getState;
  qa().openVerdict('PASS');
  const old = qa().verdictDraft!;
  qa().enterRelease('and-rc4', 'TFP-EX-1204', 'px8');
  qa().openVerdict('FAIL');
  await expect(qa().confirmVerdict(old)).rejects.toThrow(/aperçu/i);
  expect(qa().tests[0].verdict).toBe('A_FAIRE');
  expect(qa().verdictDraft?.execution).toBe('TFP-EX-1204');
});

test('V prépare : annulation sans envoi, confirmation manuelle seulement', async ({ page }) => {
  await page.goto('/cockpit');
  await expect(page.locator('header').getByText(/^\d{2}:\d{2}:\d{2}$/)).toHaveCount(1);
  const draft = page.getByRole('region', { name: 'Verdict à confirmer' });
  await page.keyboard.press('v');
  await expect(draft.locator('pre')).toContainText('testExecIssueKey');
  await draft.getByRole('button', { name: 'Annuler', exact: true }).click();
  await expect(draft).toHaveCount(0);
  await expect(page.getByText(/envoyé à Xray pour/)).toHaveCount(0);
  await page.keyboard.press('v');
  await draft.getByRole('button', { name: 'Confirmer et envoyer à Xray' }).click();
  await expect(page.getByText(/envoyé à Xray pour/)).toBeVisible();
});
