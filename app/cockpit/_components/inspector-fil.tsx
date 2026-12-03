'use client';

import RemotePublication from '@/app/_components/remote-publication';
import { useMemo, useState } from 'react';
import {
  Bug, CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, ClipboardCheck, Footprints, Gavel, Lightbulb, ListOrdered, Loader2, Send, X, XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQa, useShallow } from '@/lib/qa-store';
import { analyzeTest, type VarCheck } from '@/lib/qa-analysis';
import type { QaData } from '@/lib/store-types';
import type { Hit, QaAction, TestCase, Verdict } from '@/lib/qa-types';
import { StatusPill, VerdictBadge, verdictMeta } from '@/components/qa/status';
import { Bar, Kbd, SectionTitle, Segmented } from './ui';

const qa = useQa.getState;
const XRAY_STATUS: Record<Verdict, string> = { PASS: 'PASSED', FAIL: 'FAILED', BLOQUE: 'BLOCKED', A_FAIRE: 'TODO' };

function VerdictPanel({ draft, test }: { draft: NonNullable<QaData['verdictDraft']>; test: TestCase | null }) {
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    setBusy(true);
    try {
      await qa().confirmVerdict(draft);
    } catch (err) {
      console.error('Envoi du verdict impossible', err);
      toast.error('Envoi du verdict à Xray impossible.');
      setBusy(false);
    }
  };
  const payload = { testExecIssueKey: draft.execution, testIssueKey: draft.testKey, status: XRAY_STATUS[draft.verdict], comment: draft.comment, evidences: draft.evidences };
  return (
    <section className="border-2 border-info/60 bg-info/5 p-2" aria-label="Verdict à confirmer">
      <SectionTitle icon={Gavel} right={<button type="button" className="btn-icon h-6 w-6" onClick={() => qa().cancelVerdict()} aria-label="Annuler le verdict"><X className="h-3.5 w-3.5" aria-hidden /></button>}>
        Verdict à confirmer · {test?.key}
      </SectionTitle>
      <p className="mb-1.5 truncate text-xs">{test?.title}</p>
      <Segmented<Verdict> label="Choisir le verdict" value={draft.verdict} onChange={(v: Verdict) => qa().updateVerdictDraft({ verdict: v })} className="mb-1.5 w-full [&>button]:flex-1 [&>button]:justify-center"
        options={(['PASS', 'FAIL', 'BLOQUE'] as Verdict[]).map((v: Verdict) => ({ value: v, label: verdictMeta(v).label, icon: verdictMeta(v).icon }))} />
      <label className="block">
        <span className="eyebrow">Commentaire Xray</span>
        <textarea className="field mt-0.5 h-16 w-full resize-y" value={draft.comment} placeholder="Constat, référence d’anomalie, contexte…" onChange={(e) => qa().updateVerdictDraft({ comment: e.target.value })} />
      </label>
      <p className="eyebrow mt-1.5">Aperçu de l’envoi</p>
      <pre className="mt-0.5 overflow-x-auto border border-border bg-background p-1.5 font-mono text-[0.62rem]">{JSON.stringify(payload, null, 2)}</pre>
      <div className="mt-2 flex flex-wrap items-center justify-end gap-1.5">
        <button type="button" className="btn" onClick={() => qa().cancelVerdict()} disabled={busy}>Annuler</button>
        <button type="button" className="btn-primary" onClick={() => void confirm()} disabled={busy}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Send className="h-3.5 w-3.5" aria-hidden />}Confirmer et envoyer à Xray
        </button>
      </div>
      <p className="mt-1 text-[0.62rem] text-muted-foreground">Confirmation ci-dessus : simulation locale. Pour écrire sur une cible réelle, utilisez le diff fournisseur ci-dessous.</p>
      <RemotePublication key={draft.session+JSON.stringify(payload)} target={{source:'Xray',execution:draft.execution,key:draft.testKey}} proposed={JSON.stringify(payload,null,2)} guard={send=>qa().confirmVerdict(draft,send)}/>
    </section>
  );
}

/** Onglet Fil & Validation : test courant, attendu / observé, verdict suggéré, fil des gestes. */
export default function InspectorFil() {
  const s = useQa(useShallow((st) => ({ tests: st.tests, currentTestId: st.currentTestId, hits: st.hits, actions: st.actions, draft: st.verdictDraft })));
  const tests = s.tests ?? [];
  const idx = Math.max(0, tests.findIndex((t: TestCase) => t.id === s.currentTestId));
  const test = tests[idx] ?? null;
  const analysis = useMemo(() => analyzeTest(test, s.hits), [test, s.hits]);
  const hitsByAction = useMemo(() => {
    const m = new Map<number, number>();
    (s.hits ?? []).forEach((h: Hit) => { if (h.source === 'cockpit') m.set(h.actionId, (m.get(h.actionId) ?? 0) + 1); });
    return m;
  }, [s.hits]);
  const actions = useMemo(() => (s.actions ?? []).slice(-40).reverse(), [s.actions]);
  const draftTest = s.draft ? tests.find((t: TestCase) => t.id === s.draft?.testId) ?? null : null;

  return (
    <div className="space-y-4 p-3">
      {s.draft && <VerdictPanel draft={s.draft} test={draftTest} />}

      <section>
        <SectionTitle icon={ClipboardCheck} right={
          <>
            <button type="button" className="btn-icon h-6 w-6" onClick={() => qa().stepTest(-1)} disabled={idx <= 0} aria-label="Test précédent"><ChevronLeft className="h-3.5 w-3.5" aria-hidden /></button>
            <span className="font-mono text-[0.65rem]">Test {idx + 1}/{tests.length}</span>
            <button type="button" className="btn-icon h-6 w-6" onClick={() => qa().stepTest(1)} disabled={idx >= tests.length - 1} aria-label="Test suivant"><ChevronRight className="h-3.5 w-3.5" aria-hidden /></button>
          </>
        }>Test courant</SectionTitle>
        {test ? (
          <div className="space-y-1.5 border border-border bg-background p-2">
            <div className="flex flex-wrap items-center gap-1">
              <span className="font-mono text-xs font-medium">{test.key}</span>
              <StatusPill tone={test.domain === 'Pub' ? 'pub' : 'data'} icon={test.domain === 'Pub' ? Lightbulb : ListOrdered} label={test.domain} />
              <VerdictBadge v={test.verdict} />
              {test.anomaly && <StatusPill tone="danger" icon={Bug} label={test.anomaly} />}
            </div>
            <p className="text-xs">{test.title}</p>
            <p className="text-[0.65rem] text-muted-foreground">Device imposé : {test.device}{test.executedAt ? ` · exécuté ${test.executedAt}` : ''}</p>
            <ol className="list-decimal space-y-0.5 pl-4 text-[0.7rem]">
              {(test.steps ?? []).map((st: string) => <li key={st}>{st}</li>)}
            </ol>
          </div>
        ) : <p className="text-xs text-muted-foreground">Aucun test dans le plan.</p>}
      </section>

      <section>
        <SectionTitle icon={ListOrdered} right={<span className="font-mono text-[0.65rem]">{analysis.coverage} % · {analysis.relevantCount} hit(s)</span>}>Attendu / observé</SectionTitle>
        <Bar value={analysis.coverage} tone={analysis.coverage === 100 ? 'success' : 'info'} className="mb-1.5" />
        <ul className="grid grid-cols-2 gap-x-2 gap-y-0.5">
          {analysis.events.map((e) => (
            <li key={e.event} className="flex items-center gap-1 font-mono text-[0.68rem]">
              {e.seen ? <CheckCircle2 className="h-3 w-3 text-success" aria-label="observé" /> : <XCircle className="h-3 w-3 text-muted-foreground" aria-label="absent" />}
              <span className={`truncate ${e.seen ? '' : 'text-muted-foreground'}`}>{e.event}</span>
              {e.seen && <span className="ml-auto text-muted-foreground">×{e.count}</span>}
            </li>
          ))}
        </ul>
        {analysis.vars.length > 0 && (
          <table className="mt-2 w-full border-collapse font-mono text-[0.65rem]">
            <thead>
              <tr className="text-left text-muted-foreground"><th className="py-0.5 font-normal">Variable</th><th className="font-normal">Attendu</th><th className="font-normal">Observé</th><th className="sr-only">Statut</th></tr>
            </thead>
            <tbody>
              {analysis.vars.map((v: VarCheck) => (
                <tr key={v.key} className="border-t border-border">
                  <td className="py-0.5 text-data">{v.key}</td>
                  <td className="truncate">{v.expected}</td>
                  <td className="truncate">{v.observed}</td>
                  <td className="text-right">{v.ok ? <CheckCircle2 className="inline h-3 w-3 text-success" aria-label="conforme" /> : v.observed === '—' ? <CircleDashed className="inline h-3 w-3 text-muted-foreground" aria-label="non observé" /> : <XCircle className="inline h-3 w-3 text-danger" aria-label="écart" />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="mt-2 border border-border bg-background p-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="eyebrow">Verdict suggéré</span>
            <VerdictBadge v={analysis.suggestion} />
            <span className="ml-auto flex gap-1">
              <button type="button" className="btn" onClick={() => qa().openAnomalyDraft()}><Bug className="h-3 w-3" aria-hidden />Anomalie<Kbd k="A" /></button>
              <button type="button" className="btn-primary" onClick={() => qa().openVerdict()} disabled={!test}><Gavel className="h-3.5 w-3.5" aria-hidden />Préparer le verdict<Kbd k="V" /></button>
            </span>
          </div>
          {analysis.reasons.length > 0 && (
            <ul className="mt-1.5 space-y-0.5 text-[0.68rem] text-muted-foreground">
              {analysis.reasons.map((r: string) => <li key={r} className="flex gap-1"><span aria-hidden>•</span>{r}</li>)}
            </ul>
          )}
        </div>
      </section>

      <section>
        <SectionTitle icon={Footprints} right={<span className="text-[0.62rem] text-muted-foreground">{s.actions?.length ?? 0} geste(s)</span>}>Fil des gestes</SectionTitle>
        {actions.length ? (
          <ol className="space-y-0.5">
            {actions.map((a: QaAction) => (
              <li key={a.id} className="grid grid-cols-[3.6rem_minmax(0,1fr)_auto] items-center gap-1.5 border-b border-border py-1">
                <span className="font-mono text-[0.62rem] text-muted-foreground">{a.time}</span>
                <span className="min-w-0">
                  <span className="block truncate text-[0.7rem]">{a.label}</span>
                  <span className="block truncate text-[0.6rem] text-muted-foreground">{a.device}</span>
                </span>
                <span className="border border-border px-1 font-mono text-[0.6rem]" title="Hits déclenchés par ce geste">{hitsByAction.get(a.id) ?? 0} hit(s)</span>
              </li>
            ))}
          </ol>
        ) : <p className="border border-dashed border-border p-3 text-center text-[0.7rem] text-muted-foreground">Aucun geste enregistré : interagissez avec le miroir.</p>}
      </section>
    </div>
  );
}
