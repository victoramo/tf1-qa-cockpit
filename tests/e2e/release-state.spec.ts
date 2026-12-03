import { expect, test } from '@playwright/test';
import { useQa } from '../../lib/qa-store';

const qa = useQa.getState;
test.beforeEach(() => useQa.setState(useQa.getInitialState(), true));

test('les campagnes gardent leurs tests et leurs résultats indépendamment', () => {
  const initial = qa().tests;
  expect(qa().enterRelease('and-rc4', 'TFP-EX-1204', 'px8')).toBe(true);
  expect(qa().tests.map(t => t.key)).not.toEqual(initial.map(t => t.key));
  expect(qa().tests.every(t => t.verdict === 'A_FAIRE')).toBe(true);
  expect(qa().installs).toHaveLength(0);
  expect(qa().fleet.find(d => d.id === 'px8')?.installedBuild).toBe('4.62.0-rc3');
  expect(qa().enterRelease('ios-rc3', 'TFP-EX-1187', 'ip15')).toBe(true);
  expect(qa().tests).toEqual(initial);
});

test('les hits hors ligne et le rejeu simulé ne sont pas attribués à la campagne suivante', () => {
  qa().setNetwork('offline');
  qa().startAutoRun('witbe1');
  const queued = [...qa().queue];
  expect(queued.length).toBeGreaterThan(0);
  qa().enterRelease('and-rc4', 'TFP-EX-1204', 'px8');
  expect(qa().autoRun.status).toBe('idle');
  expect(qa().queue).toEqual([]);
  qa().enterRelease('ios-rc3', 'TFP-EX-1187', 'ip15');
  expect(qa().autoRun.status).toBe('running');
  expect(qa().queue).toEqual(queued);
  expect(qa().network).toBe('offline');
  qa().setNetwork('wifi');
  expect(qa().hits.filter(h => queued.includes(h.id)).every(h => h.status === 200)).toBe(true);
});

test('une anomalie confirmée reste dans sa campagne si la réponse arrive après un changement de campagne', async () => {
  qa().openAnomalyDraft();
  const draft = qa().anomalyDraft!;
  const sending = qa().submitAnomaly({ draft, jira: true, slack: false });
  qa().enterRelease('and-rc4', 'TFP-EX-1204', 'px8');
  qa().openAnomalyDraft();
  const nextDraft = qa().anomalyDraft;
  await sending;
  expect(qa().anomalies).toHaveLength(0);
  expect(qa().anomalyDraft).toBe(nextDraft);
  qa().enterRelease('ios-rc3', 'TFP-EX-1187', 'ip15');
  expect(qa().anomalies[0].title).toBe(draft.title);
});

test('un ancien aperçu Jira ne peut pas confirmer une anomalie modifiée', async () => {
  qa().openAnomalyDraft();
  const preview = { draft: qa().anomalyDraft!, jira: true, slack: false };
  qa().updateAnomalyDraft({ title: 'Nouveau constat' });
  await expect(qa().submitAnomaly(preview)).rejects.toThrow(/aperçu/i);
  expect(qa().anomalyDraft?.title).toBe('Nouveau constat');
});

test('un changement de contexte invalide les aperçus et ne garde pas une build Android sur iOS', async () => {
  qa().enterRelease('and-rc4', 'TFP-EX-1204', 'px8');
  qa().openVerdict('PASS');
  const preview = qa().verdictDraft!;
  qa().setEnv('PROD');
  await expect(qa().confirmVerdict(preview)).rejects.toThrow(/aperçu/i);
  qa().openVerdict('PASS');
  qa().setActiveDevice('ip15');
  expect(qa().verdictDraft).toBeNull();
  expect(qa().activeBuildId).toBeNull();
});

test('une cible absente, hors ligne ou incompatible ne change pas la session', () => {
  for (const id of ['inconnu', 'emu7', 'ip15']) expect(qa().enterRelease('and-rc4', 'TFP-EX-1204', id)).toBe(false);
  expect(qa().enterRelease('and-rc4', 'absente', 'px8')).toBe(false);
  expect(qa().activeDeviceId).toBe('ip15');
  expect(qa().activeExecution).toBe('TFP-EX-1187');
});
