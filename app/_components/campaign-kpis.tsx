'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { AlertTriangle, Bug, CalendarClock, CheckCircle2, ClipboardCheck, Database, Loader2, MonitorSmartphone, ShieldCheck, type LucideIcon } from 'lucide-react';
import { useQa } from '@/lib/qa-store';
import { EXPECTED_VERSION } from '@/lib/mock-fleet';
import { CAMPAIGNS } from '@/lib/releases';
import type { Anomaly, FleetDevice, TestAccount, TestCase, Verdict } from '@/lib/qa-types';
import { VerdictBadge, verdictMeta } from '@/components/qa/status';

const ORDER: Verdict[] = ['PASS', 'FAIL', 'BLOQUE', 'A_FAIRE'];
const BAR: Record<Verdict, string> = { PASS: 'bg-success', FAIL: 'bg-danger', BLOQUE: 'bg-warning', A_FAIRE: 'bg-muted-foreground/40' };

function Kpi({ icon: Icon, label, value, sub, tone }: { icon: LucideIcon; label: string; value: string; sub: string; tone: string }) {
  return (
    <div className="panel flex flex-col gap-2 p-4 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        <Icon className={`h-4 w-4 ${tone}`} aria-hidden />
      </div>
      <span className="font-mono text-3xl font-light tracking-tight">{value}</span>
      <span className="text-xs text-muted-foreground">{sub}</span>
    </div>
  );
}

function useCampaignInfo() {
  const campaign = useQa(s => CAMPAIGNS[s.activeExecution]);
  const version = useQa(s => s.builds.find(b => b.id === s.activeBuildId)?.version ?? EXPECTED_VERSION);
  return { campaign, version };
}
export function CampaignHeading() {
  const { campaign, version } = useCampaignInfo();
  return <p className="text-sm text-muted-foreground">{campaign.name} · {campaign.sprint} · build ciblée <span className="font-mono text-foreground">{version}</span></p>;
}
export default function CampaignKpis() {
  const { campaign, version } = useCampaignInfo();
  const tests = useQa((s) => s.tests);
  const anomalies = useQa((s) => s.anomalies);
  const fleet = useQa((s) => s.fleet);
  const accounts = useQa((s) => s.accounts);
  const currentTestId = useQa((s) => s.currentTestId);
  const jdd = useQa((s) => s.jdd);
  const startJdd = useQa((s) => s.startJdd);

  const stats = useMemo(() => {
    const count = (v: Verdict) => (tests ?? []).filter((t: TestCase) => t.verdict === v).length;
    const counts = { PASS: count('PASS'), FAIL: count('FAIL'), BLOQUE: count('BLOQUE'), A_FAIRE: count('A_FAIRE') } as Record<Verdict, number>;
    const total = tests?.length ?? 0;
    const executed = total - counts.A_FAIRE;
    const online = (fleet ?? []).filter((d: FleetDevice) => d.status !== 'hors_ligne');
    const conform = online.filter((d: FleetDevice) => d.installedBuild === EXPECTED_VERSION).length;
    const open = (anomalies ?? []).filter((a: Anomaly) => a.status !== 'Corrigée');
    return {
      counts, total, executed,
      passRate: executed ? Math.round((counts.PASS / executed) * 100) : 0,
      open: open.length, blocking: open.filter((a: Anomaly) => a.severity === 'Bloquante' || a.severity === 'Critique').length,
      online: online.length, conform,
      awaiting: (accounts ?? []).filter((a: TestAccount) => a.state === 'attente_reset' || a.warm < 50).length,
    };
  }, [tests, anomalies, fleet, accounts]);

  const idx = Math.max(0, (tests ?? []).findIndex((t: TestCase) => t.id === currentTestId));
  const current = tests?.[idx];
  const jddValues = Object.values(jdd?.progress ?? {});
  const jddAvg = jddValues.length ? Math.round(jddValues.reduce((a: number, b: number) => a + b, 0) / jddValues.length) : 0;

  return (
    <section id="campagne" className="scroll-mt-16 space-y-4" aria-labelledby="campagne-title">
      <h3 id="campagne-title" className="sr-only">KPIs et campagne active</h3>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={ClipboardCheck} label="Avancement du plan" value={`${stats.executed}/${stats.total}`} sub={`${stats.counts.A_FAIRE} tests restants · exécution ${campaign.execution}`} tone="text-primary" />
        <Kpi icon={CheckCircle2} label="Taux de PASS" value={`${stats.passRate} %`} sub={`${stats.counts.PASS} PASS · ${stats.counts.FAIL} FAIL · ${stats.counts.BLOQUE} bloqué`} tone="text-success" />
        <Kpi icon={Bug} label="Anomalies ouvertes" value={String(stats.open)} sub={`${stats.blocking} bloquante(s) ou critique(s)`} tone="text-danger" />
        <Kpi icon={ShieldCheck} label="Flotte conforme" value={`${stats.conform}/${stats.online}`} sub={`devices en ligne sur ${EXPECTED_VERSION}`} tone="text-info" />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="panel space-y-4 p-4 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="eyebrow">Campagne active · {campaign.tool}</p>
              <p className="mt-1 text-base font-medium">{campaign.name}</p>
              <p className="font-mono text-xs text-muted-foreground">Plan {campaign.plan} · Exécution {campaign.execution} · {campaign.sprint}</p>
            </div>
            <Link href="/cockpit" className="btn">Reprendre le test {idx + 1}/{stats.total}</Link>
          </div>

          <div>
            <div className="flex h-3 w-full overflow-hidden bg-muted" role="img" aria-label={`Répartition des verdicts : ${ORDER.map((v: Verdict) => `${stats.counts[v]} ${verdictMeta(v).label}`).join(', ')}`}>
              {ORDER.map((v: Verdict) => (
                <div key={v} className={`${BAR[v]} h-full transition-all duration-500`} style={{ width: `${stats.total ? (stats.counts[v] / stats.total) * 100 : 0}%` }} />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-3">
              {ORDER.map((v: Verdict) => (
                <span key={v} className="flex items-center gap-1.5 text-xs"><VerdictBadge v={v} /><span className="font-mono text-muted-foreground">{stats.counts[v]}</span></span>
              ))}
            </div>
          </div>

          <div className="grid gap-3 border-t border-border pt-3 md:grid-cols-2">
            <div>
              <p className="eyebrow">Test en cours</p>
              <p className="mt-1 text-sm"><span className="font-mono text-primary">Test {idx + 1}/{stats.total}</span> · {current?.key ?? '—'}</p>
              <p className="text-sm text-foreground">{current?.title ?? '—'}</p>
              {current && <div className="mt-1"><VerdictBadge v={current.verdict} /></div>}
            </div>
            <div>
              <p className="eyebrow flex items-center gap-1"><MonitorSmartphone className="h-3 w-3" aria-hidden /> Device imposé</p>
              <p className="mt-1 text-sm">{current?.device ?? '—'}</p>
              <p className="text-xs text-muted-foreground">Domaine {current?.domain ?? '—'} · build ciblée {version}</p>
            </div>
          </div>
        </div>

        <div className="panel flex flex-col gap-3 border-l-4 border-l-warning p-4 shadow-sm" role="region" aria-label="Alerte reset PRÉPROD">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-warning" aria-hidden />
            <p className="text-sm font-medium">Reset PRÉPROD du lundi · <span className="text-warning">{campaign.nextResetIn}</span></p>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="text-muted-foreground">Dernier reset</dt><dd>{campaign.lastReset}</dd>
            <dt className="text-muted-foreground">Prochain reset</dt><dd className="flex items-center gap-1"><CalendarClock className="h-3 w-3" aria-hidden />{campaign.nextReset}</dd>
            <dt className="text-muted-foreground">À rechauffer</dt><dd>{stats.awaiting} compte(s) de test (historique, recos, offres)</dd>
          </dl>
          {jdd?.running && (
            <div className="space-y-1" aria-live="polite">
              <div className="flex justify-between text-xs"><span className="flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" aria-hidden /> Job TARS « Préparer les JDD »</span><span className="font-mono">{jddAvg} %</span></div>
              <div className="h-1.5 bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${jddAvg}%` }} /></div>
            </div>
          )}
          {!jdd?.running && jdd?.doneAt && <p className="flex items-center gap-1 text-xs text-success"><CheckCircle2 className="h-3 w-3" aria-hidden /> JDD prêts · {jdd.doneAt}</p>}
          <button type="button" className="btn-primary mt-auto py-2" onClick={startJdd} disabled={jdd?.running}>
            <Database className="h-3.5 w-3.5" aria-hidden /> Préparer les JDD / comptes
          </button>
        </div>
      </div>
    </section>
  );
}
