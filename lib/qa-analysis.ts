// Analyse attendu / observé d'un cas de test à partir des hits capturés (verdict suggéré, jamais envoyé seul).
import type { Hit, TestCase, Verdict } from './qa-types';

export interface VarCheck {
  key: string;
  expected: string;
  observed: string;
  ok: boolean;
}

export interface TestAnalysis {
  events: { event: string; seen: boolean; count: number }[];
  vars: VarCheck[];
  issues: Hit[];
  suggestion: Verdict;
  reasons: string[];
  coverage: number;
  relevantCount: number;
}

const EMPTY: TestAnalysis = { events: [], vars: [], issues: [], suggestion: 'A_FAIRE', reasons: ['Aucun test sélectionné.'], coverage: 0, relevantCount: 0 };

export function analyzeTest(test: TestCase | null | undefined, hits: Hit[] | null | undefined): TestAnalysis {
  if (!test) return EMPTY;
  const ours = (hits ?? []).filter((h: Hit) => h?.ours && h?.source === 'cockpit');
  const expectedEvents = test.expectedEvents ?? [];
  const relevant = ours.filter((h: Hit) => expectedEvents.includes(h.event));
  const events = expectedEvents.map((event: string) => {
    const count = relevant.filter((h: Hit) => h.event === event).length;
    return { event, seen: count > 0, count };
  });
  const vars: VarCheck[] = Object.entries(test.expectedVars ?? {}).map(([key, expected]: [string, string]) => {
    const candidates = relevant.filter((h: Hit) => Object.prototype.hasOwnProperty.call(h.payload ?? {}, key));
    const present = candidates.filter((h: Hit) => h.payload?.[key] !== null && h.payload?.[key] !== undefined && h.payload?.[key] !== '');
    if (expected === 'présent') {
      return { key, expected, observed: candidates.length ? `${present.length}/${candidates.length} hits` : '—', ok: candidates.length > 0 && present.length === candidates.length };
    }
    const last = present[present.length - 1];
    const observed = last ? String(last.payload?.[key]) : '—';
    return { key, expected, observed, ok: observed === expected };
  });
  const issues = relevant.filter((h: Hit) => (h.missing?.length ?? 0) > 0 || h.envWarn);
  const reasons: string[] = [];
  const seenImpr = new Map<string, number>();
  relevant
    .filter((h: Hit) => h.event === 'impression' && h.payload?.ad_format === 'Pause Ad')
    .forEach((h: Hit) => {
      const k = `${h.actionId}-${String(h.payload?.ad_id ?? '')}-${h.session}`;
      seenImpr.set(k, (seenImpr.get(k) ?? 0) + 1);
    });
  const dup = [...seenImpr.values()].some((n: number) => n > 1);

  let suggestion: Verdict = 'A_FAIRE';
  if (!relevant.length) {
    reasons.push('Aucun hit attendu observé : exécuter le scénario dans le miroir.');
  } else {
    events.filter((e) => !e.seen).forEach((e) => reasons.push(`Événement attendu absent : ${e.event}`));
    vars.filter((v: VarCheck) => !v.ok).forEach((v: VarCheck) => reasons.push(`${v.key} : attendu « ${v.expected} », observé « ${v.observed} »`));
    if (issues.length) reasons.push(`${issues.length} hit(s) non conforme(s) (clés manquantes ou env ≠ preprod)`);
    if (dup) reasons.push('Impression Pause Ad dupliquée (même ad_id).');
    const allSeen = events.every((e) => e.seen);
    if (allSeen && !reasons.length) suggestion = 'PASS';
    else if (!allSeen && !issues.length && !dup && vars.every((v: VarCheck) => v.ok || v.observed === '—')) {
      suggestion = 'A_FAIRE';
      reasons.unshift('Scénario incomplet : poursuivre l’exécution.');
    } else suggestion = 'FAIL';
  }
  const coverage = events.length ? Math.round((events.filter((e) => e.seen).length / events.length) * 100) : 0;
  return { events, vars, issues, suggestion, reasons, coverage, relevantCount: relevant.length };
}
