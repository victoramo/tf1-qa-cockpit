'use client';

import HubLauncher from './hub-launcher';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ChevronDown, GitBranch } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CAMPAIGNS } from '@/lib/releases';
import { useQa, useShallow } from '@/lib/qa-store';
import type { Build } from '@/lib/qa-types';

export default function ReleaseSheet({ build, close }: { build: Build; close: () => void }) {
  const s = useQa(useShallow(st => ({ release: st.releases[build.id], fleet: st.fleet, active: st.activeExecution, tests: st.tests, work: st.inactiveWork, assign: st.assignCampaign })));
  const targets = s.fleet.filter(d => d.buildTarget === build.target && d.channel === build.channel && d.status !== 'hors_ligne');
  const [choice, setChoice] = useState('');
  const device = targets.find(d => d.id === choice) ?? targets.find(d => d.status === 'dispo') ?? targets[0];
  const { execution, changes, stories, risk } = s.release;
  const tests = execution === s.active ? s.tests : s.work[execution]?.tests ?? [];
  const url = new URLSearchParams({ device: device?.id ?? '', build: build.id, campaign: execution });
  return <Sheet open onOpenChange={open => { if (!open) close(); }}><SheetContent data-qa-layer data-testid="release-sheet" className="w-full overflow-y-auto sm:max-w-lg" onCloseAutoFocus={e => { e.preventDefault(); document.getElementById('release-' + build.id)?.focus(); }}>
    <SheetHeader className="text-left"><p className="eyebrow flex items-center gap-2"><GitBranch size={14} />Fiche release · simulation</p><SheetTitle>{build.version} <span className="font-mono text-muted-foreground">#{build.number}</span></SheetTitle><SheetDescription>{build.target} · {build.channel} · {build.branch}</SheetDescription></SheetHeader>
    <div className="mt-6 space-y-6 text-sm">
      <HubLauncher campaign={execution} buildId={build.id}/>
      <section><div className="mb-3 flex items-center justify-between"><h3 className="font-medium">Ce qui change</h3><span className="bg-muted px-2 py-1 text-xs">Risque QA : {risk}</span></div><ul className="space-y-3">{changes.map(c => <li key={c.category}><span className="eyebrow">{c.category}</span><p>{c.text}</p></li>)}</ul></section>
      <section className="space-y-2 border-t pt-4"><h3 className="font-medium">User stories embarquées</h3>{stories.map(us => <details key={us.key} className="border bg-card p-3"><summary className="cursor-pointer list-none"><span className="font-mono text-info">{us.key}</span><span className="ml-2 text-xs text-muted-foreground">{us.status}</span><ChevronDown size={14} className="float-right" /><span className="mt-1 block">{us.title}</span></summary><p className="eyebrow mt-3">Critères d’acceptation</p><ul className="list-disc space-y-1 pl-5 text-xs">{us.acceptance.map(a => <li key={a}>{a}</li>)}</ul></details>)}</section>
      <section className="space-y-3 border-t pt-4"><label className="block">Campagne Xray<select data-testid="release-campaign" className="field mt-1 block h-9 w-full" value={execution} onChange={e => s.assign(build.id,e.target.value)}>{Object.values(CAMPAIGNS).map(c => <option key={c.execution} value={c.execution}>{c.execution} · {c.name}</option>)}</select></label><p className="text-xs text-muted-foreground" role="status">{tests.filter(t => t.verdict !== 'A_FAIRE').length}/{tests.length} tests exécutés</p>
      <label className="block">Cible du cockpit<select data-testid="release-device" className="field mt-1 block h-9 w-full" value={device?.id ?? ''} disabled={!device} onChange={e => setChoice(e.target.value)}>{targets.map(d => <option key={d.id} value={d.id}>{d.short}</option>)}</select></label>
      {device ? <><p className="text-xs text-muted-foreground">Installé : {device.installedBuild ?? 'aucun build'}. Ouvrir la session ne lance pas d’installation.</p><Link data-testid="release-open-cockpit" className="btn-primary" href={'/cockpit?' + url.toString()}>Ouvrir le cockpit <ArrowRight size={14} /></Link></> : <p>Aucune cible compatible en ligne.</p>}
      </section>
    </div>
  </SheetContent></Sheet>;
}
