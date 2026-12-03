import { BUILDS, CAMPAIGN } from './mock-fleet';
import { INITIAL_TESTS } from './mock-content';
import { compatible } from './install-targets';
import type { Build, FleetDevice, TestCase } from './qa-types';

export type Campaign = typeof CAMPAIGN;
export const ANDROID_EXECUTION = 'TFP-EX-1204';
export const CAMPAIGNS: Record<string, Campaign> = {
  [CAMPAIGN.execution]: CAMPAIGN,
  [ANDROID_EXECUTION]: { ...CAMPAIGN, execution: ANDROID_EXECUTION, plan: 'TFP-QA-4620-AND', name: 'Android RC4 — fiabilité du lecteur', sprint: 'Sprint 49' },
};
/** Un lien sélectionne une campagne connue sans modifier l’association par défaut de la release. */
export function isReleaseTarget(build: Build | undefined, device: FleetDevice | undefined, execution: string | null): boolean {
  return !!build && !!device && device.status !== 'hors_ligne' && compatible(device, build) && !!execution && Object.prototype.hasOwnProperty.call(CAMPAIGNS, execution);
}
export type Story = { key: string; title: string; status: string; acceptance: string[] };
export type Release = { buildId: string; execution: string; risk: 'Modéré' | 'Élevé'; changes: { category: 'Nouveautés' | 'Améliorations' | 'Correctifs'; text: string }[]; stories: Story[] };

const androidStories: Story[] = [
  { key: 'TFP-4881', title: 'Qualifier le démarrage à froid Android', status: 'À valider', acceptance: ['Un seul app_launch par démarrage.', 'La version installée est présente dans le hit display.'] },
  { key: 'TFP-4884', title: 'Conserver la corrélation du preroll', status: 'En recette', acceptance: ['Le même ad_id relie ad_request et start.', 'Les quatre quartiles restent ordonnés.'] },
];
function release(b: Build): Release {
  const rc4 = b.id === 'and-rc4';
  return { buildId: b.id, execution: rc4 ? ANDROID_EXECUTION : CAMPAIGN.execution, risk: rc4 || b.status === 'bloque' || b.status === 'no_go' ? 'Élevé' : 'Modéré',
    changes: rc4 ? [{ category: 'Nouveautés', text: 'Instrumentation du cold start Android.' }, { category: 'Améliorations', text: 'Corrélation des événements du preroll.' }, { category: 'Correctifs', text: 'Rétablissement du marquage de la première page après reprise.' }] : [{ category: 'Améliorations', text: b.note }],
    stories: rc4 ? androidStories : [{ key: b.platform === 'web' ? 'TFP-4860' : b.platform === 'tv' ? 'TFP-4862' : 'TFP-4861', title: 'Recette de lecture · ' + b.target, status: 'En recette', acceptance: ['Le build se lance sur une cible compatible.', 'Les hits de lecture sont rattachés à la session active.'] }] };
}
export function seedReleases(): Record<string, Release> { return Object.fromEntries(BUILDS.map(b => [b.id, release(b)])); }
export function seedAndroidTests(): TestCase[] {
  return INITIAL_TESTS.slice(0, 2).map((t,i) => ({ ...t, id: 'rc4-' + t.id, key: 'TFP-T-' + (421 + i), device: 'Android · Firebase', verdict: 'A_FAIRE', executedAt: null, comment: '', anomaly: null,
    expectedVars: { ...t.expectedVars, ...(i === 0 ? { tVersion: '4.62.0-rc4' } : {}) } }));
}
