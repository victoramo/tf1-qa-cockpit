'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { DeviceStatusBadge } from '@/components/qa/status';
import { cohortOf, coverage, ranked, recommend, shareLabel } from '@/lib/audience';
import { DeadlineSwitch } from './audience-card';
import { compatible, installStage } from '@/lib/install-targets';
import { useQa, useShallow } from '@/lib/qa-store';
import type { Build } from '@/lib/qa-types';

export default function InstallSheet({ build, close }: { build: Build; close: () => void }) {
  const { fleet, jobs, start } = useQa(useShallow(s => ({ fleet: s.fleet, jobs: s.installs, start: s.startInstall })));
  const {rows,deadline,origin}=useQa(useShallow(s=>({rows:s.audience,deadline:s.deadline,origin:s.audienceOrigin})));
  const candidates=fleet.filter(d=>compatible(d,build));const devices=deadline?ranked(candidates,rows):candidates;
  const [connected,setConnected]=useState(false),[errors,setErrors]=useState<Record<string,string>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const available = devices.filter(d => d.status !== 'hors_ligne' && !jobs.some(j => j.deviceId === d.id));
  const checked = selected.filter(id => available.some(d => d.id === id));
  const install = (ids: string[]) => { ids.forEach(id => {setErrors(prev=>({...prev,[id]:''}));void Promise.resolve(start(id, build.id,connected)).catch(e=>setErrors(prev=>({...prev,[id]:'Installation non confirmée · '+(e instanceof Error?e.message:'Service indisponible.')})));}); setSelected(prev => prev.filter(id => !ids.includes(id))); };
  return <Sheet open onOpenChange={open => { if (!open) close(); }}><SheetContent data-qa-layer data-testid="install-sheet" className="w-full overflow-y-auto sm:max-w-lg" onCloseAutoFocus={e => { e.preventDefault(); document.getElementById('install-' + build.id)?.focus(); }}>
    <SheetHeader className="text-left"><p className="eyebrow">Flotte · {connected?'fournisseur':'simulation'}</p><SheetTitle>Installer {build.version}</SheetTitle><SheetDescription>#{build.number} · {build.target} · {build.channel}. Seules les cibles compatibles sont proposées.</SheetDescription></SheetHeader>
    <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={connected} onChange={e=>{setConnected(e.target.checked);setSelected([]);setErrors({});}}/>Installation fournisseur</label>{connected&&<p className="text-xs">Profil serveur requis. Un clic sur Installer demande une installation réelle.</p>}
    {build.env === 'prod' && <p className="mt-4 text-sm text-warning">Attention : build PROD sur la flotte PRÉPROD.</p>}
    <div className="mt-4 space-y-2"><DeadlineSwitch/>{deadline&&<div className="space-y-1"><button className="btn" onClick={()=>setSelected(recommend(available,rows).map(d=>d.id))}>Sélectionner les cibles recommandées</button><p className="text-xs">Couverture {origin} : {shareLabel(coverage(checked,rows))}</p></div>}</div>
    <ul className="my-5 space-y-2">{devices.map(d => {
      const job = jobs.find(j => j.deviceId === d.id), disabled = d.status === 'hors_ligne' || !!job;
      return <li key={d.id} className="space-y-2 border bg-card p-3"><div className="flex items-center gap-2"><label className="flex flex-1 items-center gap-2 text-sm font-medium"><input type="checkbox" data-testid={'target-' + d.id} disabled={disabled} checked={checked.includes(d.id)} onChange={e => setSelected(prev => e.target.checked ? [...prev,d.id] : prev.filter(id => id !== d.id))} />{d.short}</label><DeviceStatusBadge s={d.status} /></div>
      <p className="text-xs text-muted-foreground">Installé : {d.installedBuild ?? 'aucun build'} · Audience GA4 ({origin}) : {shareLabel(cohortOf(d.id,rows)?.share)}</p>
      <div className="flex items-center justify-between gap-2"><span data-testid={'install-result-' + d.id} className="text-xs">{job?.connected?'En attente de confirmation fournisseur':errors[d.id]||(connected&&installStage(d,build,job)==='Prêt à tester'&&d.history.find(h=>h.what.startsWith('Install '))?.who!=='Fournisseur'?'Installation fournisseur non vérifiée':installStage(d,build,job))}</span><button type="button" className="btn" disabled={disabled} aria-label={'Installer sur ' + d.short} onClick={() => install([d.id])}><Download size={13} />Installer</button></div>
      {job && !job.connected && <progress aria-label={'Progression sur ' + d.short} className="h-1 w-full" max={100} value={job.progress} />}</li>;
    })}</ul>
    {!devices.length && <p className="text-sm text-muted-foreground">Aucune cible compatible dans la flotte.</p>}
    <button type="button" className="btn-primary" disabled={!checked.length} onClick={() => install(checked)}>Installer la sélection ({checked.length})</button>
  </SheetContent></Sheet>;
}
