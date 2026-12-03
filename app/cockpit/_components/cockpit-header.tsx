'use client';

import { ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Loader2, MonitorSmartphone, Play, TriangleAlert, WifiOff } from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { EXPECTED_VERSION } from '@/lib/mock-fleet';
import { NETWORK_LABEL } from '@/lib/store-core';
import { SCREEN_LABEL } from '@/lib/store-player';
import { VerdictBadge } from '@/components/qa/status';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Conditions, TechnicalActions } from './cockpit-tools';

const qa = useQa.getState;
function TestNavigator() {
  const { tests, id } = useQa(useShallow(s => ({ tests: s.tests, id: s.currentTestId })));
  const index = tests.findIndex(t => t.id === id), test = tests[index];
  if (!test) return null;
  return <div role="group" aria-label="Test courant" className="inline-flex shrink-0 items-center gap-1">
    <button type="button" className="studio-icon" aria-label="Test précédent" disabled={index === 0} onClick={() => qa().stepTest(-1)}><ChevronLeft size={15} /></button>
    <span className="whitespace-nowrap font-mono text-xs" title={`${test.key} · ${test.title}`}>Test {index + 1}/{tests.length}</span>
    <VerdictBadge v={test.verdict} />
    <button type="button" className="studio-icon" aria-label="Test suivant" disabled={index === tests.length - 1} onClick={() => qa().stepTest(1)}><ChevronRight size={15} /></button>
  </div>;
}

/** Une ligne de contexte ; la scène n'a pas de second bandeau de métadonnées. */
export default function CockpitHeader() {
  const s = useQa(useShallow(st => ({ device: st.fleet.find(d => d.id === st.activeDeviceId), env: st.env, launched: st.app.launched,
    requested: st.builds.find(b => b.id === st.activeBuildId), execution: st.activeExecution, screen: st.app.screen, session: st.session, job: st.installs.find(j => j.deviceId === st.activeDeviceId), network: st.network, geo: st.geo, queue: st.queue.length })));
  const d = s.device;
  if (!d) return null;
  const reason = !d.installedBuild ? 'Aucun build' : d.installedBuild !== (s.requested?.version ?? EXPECTED_VERSION) ? 'Non conforme' : '';
  const offline = s.network === 'offline';
  const status = reason || (offline ? 'Hors ligne' : s.env === 'PROD' ? 'Attention : PROD' : s.launched ? 'App lancée' : 'Prêt à lancer');
  const Icon = offline ? WifiOff : reason || s.env === 'PROD' ? TriangleAlert : CircleCheck;
  const meta = [['Appareil', d.name], ['OS', `${d.os} ${d.osVersion}${d.browser ? ` · ${d.browser}` : ''}`], ['Build installé', d.installedBuild ?? 'Aucun build'], ['Build ciblée', s.requested?.version ?? EXPECTED_VERSION], ['Campagne', s.execution], ['État', status], ['Réseau', `${NETWORK_LABEL[s.network]}${offline ? ` · ${s.queue} en file` : ''}`], ['Géolocalisation', s.geo], ['Session', s.session], ['Écran', s.launched ? SCREEN_LABEL[s.screen] : 'App fermée']];
  return <section aria-label="Contexte de test" data-testid="cockpit-context" className="studio-context no-print">
    <Popover><PopoverTrigger asChild><button type="button" className="studio-device" data-testid="device-trigger" aria-label={`Détails de la cible : ${d.name}`}>
      <MonitorSmartphone size={15} className="shrink-0 text-info" /><span className="truncate font-medium">{d.short}</span><ChevronDown size={12} className="shrink-0" />
    </button></PopoverTrigger><PopoverContent align="start" data-qa-layer data-testid="device-details" aria-label="Détails de la cible" className="studio-popover">
      <p className="eyebrow mb-3">Cible active</p><dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-xs">{meta.map(([k,v]) => <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="break-words text-right">{v}</dd></div>)}</dl>
      <div className="studio-mobile-test mt-4"><TestNavigator /></div>
    </PopoverContent></Popover>
    <span className="studio-os truncate font-mono text-xs text-muted-foreground">{d.os} {d.osVersion} · {d.installedBuild ?? '—'}{s.requested && s.requested.version !== d.installedBuild ? ' → ' + s.requested.version : ''}</span>
    <span className={`studio-state ${reason || offline || s.env === 'PROD' ? 'text-warning' : 'text-success'}`} title={status}><Icon size={13} aria-hidden /><span className={reason || offline || s.env === 'PROD' ? 'truncate' : 'studio-state-label'}>{status}</span></span>
    {s.job && <span role="status" className="flex shrink-0 items-center gap-1 text-xs text-info"><Loader2 size={12} className="animate-spin" />{Math.round(s.job.progress)} %</span>}
    <div className="studio-test"><TestNavigator /></div>
    <div className="ml-auto flex shrink-0 items-center gap-1"><Conditions device={d} /><TechnicalActions installed={!!d.installedBuild} />
    {!s.launched && <button type="button" className="btn-primary h-8" aria-label="Lancer l’app" disabled={!d.installedBuild} onClick={() => qa().launchApp(false)}><Play size={13} /><span className="max-sm:sr-only">Lancer l’app</span></button>}</div>
  </section>;
}
