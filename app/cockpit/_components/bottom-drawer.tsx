'use client';

import { useMemo, useState } from 'react';
import {
  Bot, Bug, ChevronDown, ClipboardList, Cpu, Crosshair, FileText, HardDrive, HeartPulse, Loader2, Maximize2, MemoryStick, PanelBottom, Server, Thermometer,
  type LucideIcon,
} from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { CAMPAIGN } from '@/lib/mock-fleet';
import type { Anomaly, EcoService, TestCase, Verdict } from '@/lib/qa-types';
import type { DrawerSize, DrawerTab } from '@/lib/store-types';
import { StatusPill, VerdictBadge } from '@/components/qa/status';
import { Gauge, ServiceTile } from '@/app/_components/ecosystem-health';
import { Bar, SectionTitle, Segmented } from './ui';
import DrawerAnomalies from './drawer-anomalies';
import DrawerAuto from './drawer-auto';
import DrawerReport from './drawer-report';

const qa = useQa.getState;
const VERDICTS: Verdict[] = ['PASS', 'FAIL', 'BLOQUE', 'A_FAIRE'];
const TABS: { id: DrawerTab; label: string; icon: LucideIcon }[] = [
  { id: 'plan', label: 'Plan de test', icon: ClipboardList },
  { id: 'anomalies', label: 'Anomalies & Preuves', icon: Bug },
  { id: 'auto', label: 'Tests Auto', icon: Bot },
  { id: 'rapport', label: 'Rapport PO', icon: FileText },
  { id: 'sante', label: 'Santé du poste', icon: HeartPulse },
];
const SIZES: { id: DrawerSize; label: string; icon: LucideIcon }[] = [
  { id: 'closed', label: 'Replier le tiroir', icon: ChevronDown },
  { id: 'open', label: 'Tiroir standard', icon: PanelBottom },
  { id: 'tall', label: 'Agrandir le tiroir', icon: Maximize2 },
];
const HEIGHT: Record<DrawerSize, string> = { closed: 'h-0', open: 'h-[300px]', tall: 'h-[55vh]' };

/** Tiroir bas repliable : plan, anomalies & preuves, tests auto, rapport PO, santé du poste. */
export default function BottomDrawer() {
  const s = useQa(useShallow((st) => ({
    tab: st.drawerTab, size: st.drawerSize, draft: st.anomalyDraft !== null, autoRunning: st.autoRun?.status === 'running',
    open: (st.anomalies ?? []).filter((a: Anomaly) => a.status !== 'Corrigée').length,
  })));
  const onTab = (t: DrawerTab) => {
    if (t === s.tab && s.size !== 'closed') qa().setDrawerSize('closed');
    else qa().openDrawer(t);
  };

  return (
    <section aria-label="Tiroir de travail" className="shrink-0 border-t-2 border-border bg-card">
      <div className="flex items-stretch border-b border-border">
        <div role="tablist" aria-label="Onglets du tiroir" className="scrollbar-none flex min-w-0 flex-1 overflow-x-auto">
          {TABS.map((t) => {
            const active = t.id === s.tab && s.size !== 'closed';
            const Icon = t.icon;
            return (
              <button key={t.id} type="button" role="tab" aria-selected={active} onClick={() => onTab(t.id)}
                className={`flex shrink-0 items-center gap-1.5 border-r border-border px-3 py-2 text-[0.72rem] font-medium transition-colors ${
                  active ? 'bg-info/10 text-info shadow-[inset_0_-2px_0_hsl(var(--info))]' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}>
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {t.label}
                {t.id === 'anomalies' && <span className="border border-danger/50 px-1 font-mono text-[0.6rem] text-danger" title="Anomalies non corrigées">{s.open}</span>}
                {t.id === 'anomalies' && s.draft && <span className="border border-warning/60 px-1 text-[0.58rem] text-warning">brouillon</span>}
                {t.id === 'auto' && s.autoRunning && <Loader2 className="h-3 w-3 animate-spin text-info" aria-label="scénario en cours" />}
              </button>
            );
          })}
        </div>
        <div className="flex shrink-0 items-center gap-1 px-2" role="group" aria-label="Taille du tiroir">
          {SIZES.map((z) => {
            const Icon = z.icon;
            return (
              <button key={z.id} type="button" className={`btn-icon h-6 w-6 ${s.size === z.id ? 'border-info/60 bg-info/15 text-info' : ''}`} aria-pressed={s.size === z.id}
                onClick={() => qa().setDrawerSize(z.id)} aria-label={z.label} title={z.label}>
                <Icon className="h-3.5 w-3.5" aria-hidden />
              </button>
            );
          })}
        </div>
      </div>
      <div role="tabpanel" className={`${HEIGHT[s.size] ?? 'h-0'} overflow-y-auto transition-[height] duration-200`}>
        {s.size !== 'closed' && (
          <>
            {s.tab === 'plan' && <PlanTab />}
            {s.tab === 'anomalies' && <DrawerAnomalies />}
            {s.tab === 'auto' && <DrawerAuto />}
            {s.tab === 'rapport' && <DrawerReport />}
            {s.tab === 'sante' && <HealthTab />}
          </>
        )}
      </div>
    </section>
  );
}

function PlanTab() {
  const { tests, currentTestId } = useQa(useShallow((st) => ({ tests: st.tests, currentTestId: st.currentTestId })));
  const [domain, setDomain] = useState<'all' | 'Data' | 'Pub'>('all');
  const [verdict, setVerdict] = useState<'all' | Verdict>('all');
  const list = tests ?? [];
  const counts = useMemo(() => {
    const c: Record<Verdict, number> = { PASS: 0, FAIL: 0, BLOQUE: 0, A_FAIRE: 0 };
    list.forEach((t: TestCase) => { c[t.verdict] = (c[t.verdict] ?? 0) + 1; });
    return c;
  }, [list]);
  const rows = useMemo(() => list.filter((t: TestCase) => (domain === 'all' || t.domain === domain) && (verdict === 'all' || t.verdict === verdict)), [list, domain, verdict]);
  const executed = list.length - counts.A_FAIRE;
  const curIdx = list.findIndex((t: TestCase) => t.id === currentTestId);
  const passRate = executed ? Math.round((counts.PASS / executed) * 100) : 0;

  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[260px_minmax(0,1fr)]">
      <div className="space-y-2">
        <SectionTitle icon={ClipboardList}>Campagne active</SectionTitle>
        <p className="text-xs font-medium">{CAMPAIGN.name}</p>
        <p className="font-mono text-[0.65rem] text-muted-foreground">{CAMPAIGN.plan} · {CAMPAIGN.execution} · {CAMPAIGN.tool}</p>
        <p className="text-[0.7rem]">Test {curIdx + 1}/{list.length} · exécutés {executed}/{list.length} · PASS {passRate} %</p>
        <Bar value={(executed / Math.max(1, list.length)) * 100} />
        <div className="grid grid-cols-2 gap-1">
          {VERDICTS.map((v: Verdict) => (
            <button key={v} type="button" aria-pressed={verdict === v} onClick={() => setVerdict(verdict === v ? 'all' : v)} title="Filtrer le plan sur ce verdict"
              className={`flex items-center justify-between gap-1 border px-1.5 py-1 ${verdict === v ? 'border-info/60 bg-info/10' : 'border-border hover:bg-accent'}`}>
              <VerdictBadge v={v} />
              <span className="font-mono text-sm">{counts[v]}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="min-w-0">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <Segmented<'all' | 'Data' | 'Pub'> label="Filtrer par domaine" value={domain} onChange={setDomain}
            options={[{ value: 'all', label: 'Tous' }, { value: 'Data', label: 'Data' }, { value: 'Pub', label: 'Pub' }]} />
          {verdict !== 'all' && <button type="button" className="btn" onClick={() => setVerdict('all')}>Retirer le filtre verdict</button>}
          <span className="ml-auto text-[0.65rem] text-muted-foreground">{rows.length} test(s)</span>
        </div>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-[0.7rem]">
              <thead>
                <tr className="border-b border-border text-left text-[0.62rem] uppercase tracking-wide text-muted-foreground">
                  <th className="px-1.5 py-1 font-medium">Clé</th><th className="font-medium">Titre</th><th className="font-medium">Domaine</th><th className="font-medium">Device imposé</th>
                  <th className="font-medium">Verdict</th><th className="font-medium">Exécuté</th><th className="font-medium">Anomalie</th><th className="sr-only">Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t: TestCase) => {
                  const cur = t.id === currentTestId;
                  return (
                    <tr key={t.id} className={`border-b border-border ${cur ? 'bg-info/10 shadow-[inset_2px_0_0_hsl(var(--info))]' : 'hover:bg-accent'}`}>
                      <td className="px-1.5 py-1 font-mono">{t.key}</td>
                      <td className="max-w-[18rem] truncate pr-2" title={t.title}>{t.title}</td>
                      <td><StatusPill tone={t.domain === 'Pub' ? 'pub' : 'data'} icon={t.domain === 'Pub' ? Server : Cpu} label={t.domain} /></td>
                      <td className="truncate pr-2 text-muted-foreground">{t.device}</td>
                      <td><VerdictBadge v={t.verdict} /></td>
                      <td className="font-mono text-muted-foreground">{t.executedAt ?? '—'}</td>
                      <td>{t.anomaly ? <StatusPill tone="danger" icon={Bug} label={t.anomaly} /> : <span className="text-muted-foreground">—</span>}</td>
                      <td className="py-1 pr-1.5 text-right">
                        <button type="button" className="btn" aria-current={cur} onClick={() => { qa().setCurrentTest(t.id); qa().setInspectorTab('fil'); }}>
                          <Crosshair className="h-3 w-3" aria-hidden />{cur ? 'En cours' : 'Exécuter'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="border border-dashed border-border p-4 text-center text-[0.7rem] text-muted-foreground">Aucun test ne correspond à ces filtres.</p>
        )}
      </div>
    </div>
  );
}

function HealthTab() {
  const { health, ecosystem } = useQa(useShallow((st) => ({ health: st.health, ecosystem: st.ecosystem })));
  const eco = ecosystem ?? [];
  return (
    <div className="grid gap-3 p-3 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div className="space-y-3 border border-border bg-background p-3">
        <p className="eyebrow">Poste QA-03 · macOS 14.5</p>
        <Gauge icon={Cpu} label="CPU" value={health?.cpu ?? 0} unit=" %" warn={70} crit={90} />
        <Gauge icon={MemoryStick} label="Mémoire" value={health?.ram ?? 0} unit=" %" warn={75} crit={90} />
        <Gauge icon={HardDrive} label="Disque (captures)" value={health?.disk ?? 0} unit=" %" warn={80} crit={92} />
        <Gauge icon={Thermometer} label="Température" value={health?.temp ?? 0} unit="°C" warn={70} crit={85} />
        <p className="font-mono text-[0.62rem] text-muted-foreground">Relevé n° {health?.tick ?? 0} · rafraîchi en continu</p>
      </div>
      <div className="min-w-0">
        <SectionTitle icon={HeartPulse} right={<span className="text-[0.62rem] text-muted-foreground">{eco.filter((e: EcoService) => e.status === 'ok').length}/{eco.length} opérationnels</span>}>Écosystème</SectionTitle>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {eco.map((svc: EcoService) => <ServiceTile key={svc.id} svc={svc} />)}
        </div>
      </div>
    </div>
  );
}
