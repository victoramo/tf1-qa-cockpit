'use client';

import { memo, useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Bug, Camera, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Circle, Columns2, CornerUpLeft, Gavel, Globe2, Home, Layers, Loader2, MonitorSmartphone,
  Package, Pause, Play, RotateCw, Undo2, Video, Wifi, WifiOff,
} from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { NETWORK_LABEL } from '@/lib/store-core';
import { SCREEN_LABEL } from '@/lib/store-player';
import type { FleetDevice } from '@/lib/qa-types';
import type { InstallJob, ParallelRun, TvKey } from '@/lib/store-types';
import { ConformityBadge, StatusPill, VerdictBadge } from '@/components/qa/status';
import MiniApp, { type AppLayout } from './mini-app';
import { Bar, Kbd } from './ui';

const qa = useQa.getState;
const rotatable = (d: FleetDevice | null | undefined) => d?.frame === 'phone' || d?.frame === 'tablet';

function frameSize(d: FleetDevice, landscape: boolean): { w: number; h: number } {
  if (d.frame === 'phone') return landscape ? { w: 620, h: 300 } : { w: 300, h: 620 };
  if (d.frame === 'tablet') return landscape ? { w: 600, h: 430 } : { w: 430, h: 600 };
  if (d.frame === 'web') return { w: 760, h: 480 };
  return { w: 800, h: 410 };
}

/** Mise à l’échelle automatique du cadre pour tenir dans la scène (ResizeObserver). */
function useFitScale(w: number, h: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries: ResizeObserverEntry[]) => {
      const r = entries?.[0]?.contentRect;
      if (!r) return;
      const s = Math.min(1, (r.width - 24) / w, (r.height - 24) / h);
      setScale(Number.isFinite(s) ? Math.max(0.3, Math.round(s * 100) / 100) : 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h]);
  return { ref, scale };
}

function RemoteBtn({ k, label, icon: Icon, primary = false }: { k: TvKey; label: string; icon: LucideIcon; primary?: boolean }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={() => qa().tvKey(k)}
      className={`flex h-8 w-8 items-center justify-center border text-white transition-colors ${primary ? 'border-primary bg-primary hover:bg-primary/80' : 'border-neutral-600 bg-neutral-800 hover:bg-neutral-700'}`}>
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
}

function TvRemote() {
  return (
    <div className="flex w-[120px] shrink-0 flex-col items-center gap-3 border border-neutral-700 bg-neutral-900 px-2 py-3" aria-label="Télécommande TV">
      <span className="text-[0.55rem] uppercase tracking-wider text-neutral-300">Télécommande</span>
      <div className="grid grid-cols-3 gap-1">
        <span /><RemoteBtn k="up" label="Haut" icon={ChevronUp} /><span />
        <RemoteBtn k="left" label="Gauche" icon={ChevronLeft} /><RemoteBtn k="ok" label="OK" icon={Circle} primary /><RemoteBtn k="right" label="Droite" icon={ChevronRight} />
        <span /><RemoteBtn k="down" label="Bas" icon={ChevronDown} /><span />
      </div>
      <div className="grid grid-cols-3 gap-1">
        <RemoteBtn k="back" label="Retour" icon={CornerUpLeft} />
        <RemoteBtn k="home" label="Accueil" icon={Home} />
        <RemoteBtn k="play" label="Lecture / pause" icon={Play} />
      </div>
    </div>
  );
}

const DeviceFrame = memo(function DeviceFrame({ device, landscape }: { device: FleetDevice; landscape: boolean }) {
  const { w, h } = frameSize(device, landscape);
  if (device.frame === 'tv') {
    return (
      <div className="flex items-center gap-4" style={{ width: w, height: h }}>
        <div className="flex flex-col items-center">
          <div className="h-[372px] w-[664px] border-[12px] border-neutral-800 bg-black shadow-2xl"><MiniApp device={device} layout="tv" landscape /></div>
          <div className="h-5 w-24 bg-neutral-800" />
          <div className="h-1.5 w-48 bg-neutral-700" />
        </div>
        <TvRemote />
      </div>
    );
  }
  if (device.frame === 'web') {
    return (
      <div className="flex flex-col border border-neutral-600 bg-neutral-900 shadow-2xl" style={{ width: w, height: h }}>
        <div className="flex shrink-0 items-center gap-2 border-b border-neutral-700 px-2 py-1.5">
          <span className="flex gap-1" aria-hidden><i className="h-2 w-2 bg-danger" /><i className="h-2 w-2 bg-warning" /><i className="h-2 w-2 bg-success" /></span>
          <span className="border border-neutral-700 bg-neutral-800 px-2 py-0.5 text-[0.6rem] text-neutral-200">TF1+ — Replay & Direct</span>
          <span className="min-w-0 flex-1 truncate border border-neutral-700 bg-black px-2 py-0.5 font-mono text-[0.6rem] text-neutral-300">https://preprod.tf1.fr/tf1plus · {device.browser ?? device.name}</span>
        </div>
        <div className="min-h-0 flex-1"><MiniApp device={device} layout="web" landscape /></div>
      </div>
    );
  }
  const layout: AppLayout = 'mobile';
  return (
    <div className="relative border-[10px] border-neutral-700 bg-black shadow-2xl transition-[width,height] duration-300" style={{ width: w, height: h }}>
      {!landscape && <span aria-hidden className="absolute left-1/2 top-0 z-50 h-4 w-24 -translate-x-1/2 bg-neutral-700" />}
      <div className={`h-full ${landscape ? '' : 'pt-3'}`}><MiniApp device={device} layout={layout} landscape={landscape} /></div>
    </div>
  );
});

function InstallBadge({ deviceId }: { deviceId: string }) {
  const job = useQa((s) => (s.installs ?? []).find((j: InstallJob) => j.deviceId === deviceId) ?? null);
  if (!job) return null;
  return (
    <span className="inline-flex items-center gap-1.5 border border-info/40 bg-card px-1.5 py-0.5 text-[0.68rem]">
      <Loader2 className="h-3 w-3 animate-spin text-info" aria-hidden />Installation {job.version} · {job.progress} %
      <Bar value={job.progress} className="w-16" />
    </span>
  );
}

function Chip({ icon: Icon, children, title }: { icon: LucideIcon; children: ReactNode; title?: string }) {
  return <span title={title} className="inline-flex items-center gap-1 border border-border bg-card px-1.5 py-0.5 text-[0.68rem] text-foreground"><Icon className="h-3 w-3 text-info" aria-hidden />{children}</span>;
}

function QBtn({ icon: Icon, label, k, onClick, disabled }: { icon: LucideIcon; label: string; k?: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" className="btn" onClick={onClick} disabled={disabled} title={k ? `${label} (${k})` : label}>
      <Icon className="h-3.5 w-3.5" aria-hidden />{label}{k && <Kbd k={k} />}
    </button>
  );
}

function DeviceBadges({ device }: { device: FleetDevice }) {
  const v = useQa(useShallow((s) => ({ network: s.network, geo: s.geo, session: s.session, screen: s.app.screen, launched: s.app.launched, env: s.env })));
  return (
    <div className="flex flex-wrap items-center gap-1">
      <Chip icon={MonitorSmartphone} title={device.kind}>{device.short} · {device.os} {device.osVersion}</Chip>
      <Chip icon={Package}>{device.installedBuild ?? 'Aucun build'}</Chip>
      <ConformityBadge installed={device.installedBuild} />
      <StatusPill tone={v.network === 'offline' ? 'warning' : 'muted'} icon={v.network === 'offline' ? WifiOff : Wifi} label={NETWORK_LABEL[v.network] ?? v.network} />
      <Chip icon={Globe2} title="Géolocalisation simulée">Géo {v.geo}</Chip>
      <Chip icon={Layers} title="Session de capture"><span className="font-mono">{v.session}</span></Chip>
      <Chip icon={Columns2}>{v.launched ? SCREEN_LABEL[v.screen] : 'App fermée'} · {v.env}</Chip>
      <InstallBadge deviceId={device.id} />
    </div>
  );
}

function QuickActions({ device }: { device: FleetDevice }) {
  const playing = useQa((s) => s.app.playing);
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 border-t border-border bg-card/80 px-2 py-1.5">
      <QBtn icon={playing ? Pause : Play} label={playing ? 'Pause' : 'Lecture'} k="Espace" onClick={() => qa().togglePlay()} />
      <QBtn icon={Undo2} label="Retour" k="Échap" onClick={() => qa().back()} />
      <QBtn icon={RotateCw} label="Pivoter" k="R" onClick={() => qa().rotate()} disabled={!rotatable(device)} />
      <QBtn icon={Camera} label="Capture" onClick={() => qa().capture('image')} />
      <QBtn icon={Video} label="Vidéo 60 s" onClick={() => qa().capture('video')} />
      <QBtn icon={Bug} label="Anomalie" k="A" onClick={() => qa().openAnomalyDraft()} />
      <button type="button" className="btn-primary" onClick={() => qa().openVerdict()} title="Préparer le verdict (V)">
        <Gavel className="h-3.5 w-3.5" aria-hidden />Verdict<span className="ml-0.5 border border-primary-foreground/50 px-1 font-mono text-[0.6rem]">V</span>
      </button>
    </div>
  );
}

function ParallelPanel() {
  const { parallel, fleet } = useQa(useShallow((s) => ({ parallel: s.parallel, fleet: s.fleet })));
  const restart = () => { qa().setMode('simple'); qa().setMode('parallele'); };
  return (
    <div className="border-t border-border bg-card px-3 py-2">
      <div className="mb-1 flex items-center gap-2">
        <p className="eyebrow">Exécution parallèle · {parallel?.length ?? 0} cibles</p>
        <button type="button" className="btn ml-auto" onClick={restart}><RotateCw className="h-3 w-3" aria-hidden />Relancer</button>
      </div>
      {!(parallel?.length) && <p className="text-xs text-muted-foreground">Aucune autre cible conforme et en ligne.</p>}
      <ul className="grid gap-1 sm:grid-cols-3">
        {(parallel ?? []).map((p: ParallelRun) => (
          <li key={p.deviceId} className="border border-border p-1.5">
            <div className="mb-1 flex items-center justify-between gap-1 text-xs">
              <span className="truncate">{(fleet ?? []).find((d: FleetDevice) => d.id === p.deviceId)?.short ?? p.deviceId}</span>
              {p.result ? <VerdictBadge v={p.result} /> : <StatusPill tone="info" icon={Loader2} spin label={`${p.progress} %`} />}
            </div>
            <Bar value={p.progress} tone={p.result === 'FAIL' ? 'danger' : p.result ? 'success' : 'info'} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Colonne 2 — miroir du device actif (ou jumeaux), zone de dépôt des builds et contenus, actions rapides. */
export default function Mirror() {
  const v = useQa(useShallow((s) => ({ activeId: s.activeDeviceId, twinId: s.twinDeviceId, mode: s.mode, orientation: s.orientation, fleet: s.fleet })));
  const [over, setOver] = useState<null | 'build' | 'content'>(null);
  const fleet = v.fleet ?? [];
  const device = fleet.find((d: FleetDevice) => d.id === v.activeId) ?? fleet[0];
  const twin = v.mode === 'jumeaux' ? fleet.find((d: FleetDevice) => d.id === v.twinId) ?? null : null;
  const landA = v.orientation === 'paysage' && rotatable(device);
  const landB = v.orientation === 'paysage' && rotatable(twin);
  const a = device ? frameSize(device, landA) : { w: 300, h: 620 };
  const b = twin ? frameSize(twin, landB) : null;
  const groupW = b ? a.w + b.w + 40 : a.w;
  const groupH = (b ? Math.max(a.h, b.h) : a.h) + 24;
  const { ref, scale } = useFitScale(groupW, groupH);

  const kindOf = (e: DragEvent<HTMLElement>): null | 'build' | 'content' => {
    const types = Array.from(e.dataTransfer?.types ?? []);
    return types.includes('application/x-build') ? 'build' : types.includes('application/x-content') ? 'content' : null;
  };
  const onDragOver = (e: DragEvent<HTMLElement>) => {
    const k = kindOf(e);
    if (!k) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (over !== k) setOver(k);
  };
  const onDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault();
    setOver(null);
    const build = e.dataTransfer?.getData('application/x-build');
    if (build && device) return void qa().startInstall(device.id, build);
    const content = e.dataTransfer?.getData('application/x-content');
    if (content) qa().openContent(content);
  };

  if (!device) return <section className="p-4 text-sm text-muted-foreground">Aucun device dans la flotte.</section>;

  return (
    <section aria-label="Miroir du device" className="flex min-w-0 flex-col border-b border-border lg:border-x xl:min-h-0 xl:border-b-0">
      <div className="border-b border-border bg-card/60 px-2 py-1.5"><DeviceBadges device={device} /></div>
      <div
        ref={ref}
        onDragOver={onDragOver}
        onDragLeave={(e: DragEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); }}
        onDrop={onDrop}
        className={`stage-bg relative h-[660px] min-h-0 xl:h-auto xl:flex-1 ${over ? 'outline-dashed outline-2 -outline-offset-8 outline-info' : ''}`}
      >
        <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          <div style={{ width: groupW * scale, height: groupH * scale }}>
            <div className="flex items-start gap-10" style={{ width: groupW, height: groupH, transform: `scale(${scale})`, transformOrigin: 'top left' }}>
              <div>
                <p className="mb-1.5 h-4 text-center text-[0.7rem] text-muted-foreground">{twin ? `Principal · ${device.short}` : `${device.name} · ${device.kind}`}</p>
                <DeviceFrame device={device} landscape={landA} />
              </div>
              {twin && (
                <div>
                  <p className="mb-1.5 h-4 text-center text-[0.7rem] text-muted-foreground">Jumeau · {twin.short} · gestes répliqués</p>
                  <DeviceFrame device={twin} landscape={landB} />
                </div>
              )}
            </div>
          </div>
        </div>
        {over && (
          <div className="pointer-events-none absolute inset-x-0 top-3 flex justify-center">
            <span className="border border-info bg-card px-2 py-1 text-xs text-info">
              {over === 'build' ? `Déposer pour installer sur ${device.short}` : 'Déposer pour ouvrir le contenu dans l’app'}
            </span>
          </div>
        )}
        <span className="pointer-events-none absolute bottom-2 right-2 font-mono text-[0.65rem] text-muted-foreground">échelle {Math.round(scale * 100)} %</span>
      </div>
      {v.mode === 'parallele' && <ParallelPanel />}
      <QuickActions device={device} />
    </section>
  );
}
