'use client';

import { memo, useMemo, useState, type DragEvent, type KeyboardEvent } from 'react';
import {
  Boxes, CheckCircle2, Clapperboard, CreditCard, Download, GripVertical, Globe, Laptop, Loader2, Monitor, PackageOpen, Smartphone, Target, TriangleAlert, Tv,
  type LucideIcon,
} from 'lucide-react';
import { DeadlineSwitch } from '@/app/_components/audience-card';
import { ranked } from '@/lib/audience';
import { useQa, useShallow } from '@/lib/qa-store';
import { EXPECTED_VERSION } from '@/lib/mock-fleet';
import type { Build, BuildChannel, FleetDevice, Platform } from '@/lib/qa-types';
import type { InstallJob, LeftTab } from '@/lib/store-types';
import { BatteryBadge, BuildStatusBadge, ConformityBadge, DeviceStatusBadge, StatusPill } from '@/components/qa/status';
import { Bar, SectionTitle, Segmented } from './ui';
import JddTab from './left-content';
import { AccountsTab, PairingTab } from './left-accounts';

const qa = useQa.getState;
const TAB_MIME = 'application/x-lefttab';

const TABS: Record<LeftTab, { label: string; icon: LucideIcon }> = {
  fleet: { label: 'Flotte & Builds', icon: Boxes },
  jdd: { label: 'JDD / Pubs', icon: Clapperboard },
  accounts: { label: 'Comptes & Paiement', icon: CreditCard },
  pairing: { label: 'Appairage TV', icon: Tv },
};

const PLATFORM_ICON: Record<Platform, LucideIcon> = { mobile: Smartphone, web: Laptop, tv: Monitor };

export default function LeftPanel() {
  const { leftTab, order } = useQa(useShallow((s) => ({ leftTab: s.leftTab, order: s.leftTabsOrder })));
  const [dragging, setDragging] = useState<LeftTab | null>(null);
  const tabs = order ?? [];

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, t: LeftTab, i: number) => {
    if (!e.altKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    e.preventDefault();
    const target = tabs[e.key === 'ArrowLeft' ? i - 1 : i + 1];
    if (target) qa().moveLeftTab(t, target);
  };

  return (
    <aside aria-label="Préparation du test" className="flex min-h-0 flex-1 flex-col bg-card">
      <div role="tablist" aria-label="Onglets de préparation (glisser pour réordonner, Alt+←/→)" className="grid grid-cols-4 border-b border-border">
        {tabs.map((t: LeftTab, i: number) => {
          const meta = TABS[t];
          const Icon = meta?.icon ?? Boxes;
          const active = t === leftTab;
          return (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={active}
              draggable
              onDragStart={(e: DragEvent<HTMLButtonElement>) => { e.dataTransfer.setData(TAB_MIME, t); e.dataTransfer.effectAllowed = 'move'; setDragging(t); }}
              onDragEnd={() => setDragging(null)}
              onDragOver={(e: DragEvent<HTMLButtonElement>) => { if (e.dataTransfer.types.includes(TAB_MIME)) e.preventDefault(); }}
              onDrop={(e: DragEvent<HTMLButtonElement>) => { const from = e.dataTransfer.getData(TAB_MIME) as LeftTab; if (from && from !== t) qa().moveLeftTab(from, t); setDragging(null); }}
              onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => onKey(e, t, i)}
              onClick={() => qa().setLeftTab(t)}
              title={`${meta?.label ?? t} — glisser pour réordonner`}
              className={`flex cursor-grab flex-col items-center gap-0.5 px-1 py-1.5 text-[0.62rem] font-medium leading-tight transition-colors ${i > 0 ? 'border-l border-border' : ''} ${
                active ? 'bg-info/10 text-info shadow-[inset_0_-2px_0_hsl(var(--info))]' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              } ${dragging === t ? 'opacity-50' : ''}`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden />
              <span className="text-center">{meta?.label ?? t}</span>
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        {leftTab === 'fleet' && <FleetTab />}
        {leftTab === 'jdd' && <JddTab />}
        {leftTab === 'accounts' && <AccountsTab />}
        {leftTab === 'pairing' && <PairingTab />}
      </div>
    </aside>
  );
}

const DeviceRow = memo(function DeviceRow({ d, active }: { d: FleetDevice; active: boolean }) {
  const Icon = PLATFORM_ICON[d.platform] ?? Smartphone;
  const off = d.status === 'hors_ligne';
  return (
    <li>
      <button type="button" onClick={() => qa().setActiveDevice(d.id)} disabled={off} aria-current={active}
        className={`flex w-full items-center gap-2 border px-2 py-1.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${active ? 'border-info/60 bg-info/10' : 'border-transparent hover:bg-accent'}`}>
        <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-info' : 'text-muted-foreground'}`} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-xs">{d.short}</span>
          <span className="block truncate font-mono text-[0.62rem] text-muted-foreground">{d.os} {d.osVersion}{d.browser ? ` · ${d.browser}` : ''} · {d.installedBuild ?? 'aucun build'}</span>
        </span>
        {d.installedBuild !== EXPECTED_VERSION && !off && <TriangleAlert className="h-3.5 w-3.5 text-warning" aria-label="Build non conforme" />}
        <DeviceStatusBadge s={d.status} />
      </button>
    </li>
  );
});

const BuildRow = memo(function BuildRow({ b, compatible, activeId }: { b: Build; compatible: boolean; activeId: string }) {
  return (
    <li
      draggable
      onDragStart={(e: DragEvent<HTMLLIElement>) => { e.dataTransfer.setData('application/x-build', b.id); e.dataTransfer.effectAllowed = 'copy'; }}
      className="flex cursor-grab items-center gap-2 border border-border bg-background px-2 py-1.5 active:cursor-grabbing"
      title="Glisser sur le miroir pour installer"
    >
      <GripVertical className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate font-mono text-[0.72rem]">
          {b.version} <span className="text-muted-foreground">({b.number})</span>
          {b.env === 'prod' && <span className="ml-1 border border-danger/50 px-1 text-[0.6rem] text-danger">PROD</span>}
        </p>
        <p className="truncate text-[0.62rem] text-muted-foreground">{b.target} · {b.channel} · {b.size}{compatible ? '' : ' · ≠ cible'}</p>
      </div>
      <BuildStatusBadge s={b.status} />
      <button type="button" className="btn px-1.5" onClick={() => qa().startInstall(activeId, b.id)} aria-label={`Installer ${b.version} sur la cible`} title="Installer en 1 clic">
        <Download className="h-3 w-3" aria-hidden />
      </button>
    </li>
  );
});

function FleetTab() {
  const { fleet, builds, installs, activeId } = useQa(useShallow((s) => ({ fleet: s.fleet, builds: s.builds, installs: s.installs, activeId: s.activeDeviceId })));
  const [platform, setPlatform] = useState<'all' | Platform>('all');
  const [channel, setChannel] = useState<'all' | BuildChannel>('all');
  const [compatOnly, setCompatOnly] = useState(false);
  const list = fleet;
  const active = list.find((d: FleetDevice) => d.id === activeId) ?? list[0];
  const deadline=useQa(s=>s.deadline),audience=useQa(s=>s.audience);
  const devices = useMemo(() => {const visible=list.filter(d=>platform==='all'||d.platform===platform);return deadline?ranked(visible,audience):visible;}, [list, platform,deadline,audience]);
  const shownBuilds = useMemo(
    () => (builds ?? []).filter((b: Build) => (channel === 'all' || b.channel === channel) && (!compatOnly || b.target === active?.buildTarget)),
    [builds, channel, compatOnly, active?.buildTarget],
  );
  const activeJob = (installs ?? []).find((j: InstallJob) => j.deviceId === active?.id);

  return (
    <>
      <section>
        <SectionTitle icon={Target}>Cible active</SectionTitle>
        <div className="space-y-1.5 border border-border bg-background p-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{active?.name}</p>
              <p className="truncate text-[0.68rem] text-muted-foreground">{active?.kind} · {active?.provider ?? '—'} · {active?.location}</p>
            </div>
            <BatteryBadge level={active?.battery ?? null} />
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <ConformityBadge installed={active?.installedBuild ?? null} />
            <StatusPill tone="info" icon={Globe} label={`Cible build : ${active?.buildTarget ?? '—'}`} />
          </div>
          <p className="font-mono text-[0.65rem] text-muted-foreground">Installé {active?.installedBuild ?? 'aucun'} · attendu {EXPECTED_VERSION} · env preprod</p>
          {activeJob && (
            <div className="space-y-1 pt-1" aria-live="polite">
              <p className="flex items-center gap-1 text-[0.68rem]"><Loader2 className="h-3 w-3 animate-spin text-info" aria-hidden />Installation {activeJob.version} — {Math.round(activeJob.progress)} %</p>
              <Bar value={activeJob.progress} tone={activeJob.warning ? 'warning' : 'info'} />
              {activeJob.warning && <p className="flex items-center gap-1 text-[0.65rem] text-warning"><TriangleAlert className="h-3 w-3" aria-hidden />{activeJob.warning}</p>}
            </div>
          )}
        </div>
      </section>

      <section>
        <SectionTitle icon={Smartphone} right={<span className="text-[0.62rem] text-muted-foreground">{devices.length} devices</span>}>Switch de cible</SectionTitle>
        <Segmented<'all' | Platform> label="Filtrer par plateforme" value={platform} onChange={setPlatform} className="mb-1.5 w-full [&>button]:flex-1 [&>button]:justify-center"
          options={[{ value: 'all', label: 'Tous' }, { value: 'mobile', label: 'Mobile', icon: Smartphone }, { value: 'web', label: 'Web', icon: Laptop }, { value: 'tv', label: 'TV', icon: Tv }]} />
        <DeadlineSwitch/>
        <ul className="space-y-0.5">
          {devices.map((d: FleetDevice) => <DeviceRow key={d.id} d={d} active={d.id === activeId} />)}
        </ul>
      </section>

      <section>
        <SectionTitle icon={PackageOpen}>Builds disponibles</SectionTitle>
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <Segmented<'all' | BuildChannel> label="Filtrer par canal" value={channel} onChange={setChannel}
            options={[{ value: 'all', label: 'Tous' }, { value: 'Firebase', label: 'Firebase' }, { value: 'TestFlight', label: 'TestFlight' }, { value: 'IPTV', label: 'IPTV' }]} />
          <label className="inline-flex items-center gap-1 text-[0.68rem] text-muted-foreground">
            <input type="checkbox" checked={compatOnly} onChange={(e) => setCompatOnly(e.target.checked)} className="accent-[hsl(var(--info))]" />
            Compatibles cible
          </label>
        </div>
        <p className="mb-1.5 text-[0.65rem] text-muted-foreground">Installer en 1 clic ou glisser un build sur le miroir.</p>
        {shownBuilds.length ? (
          <ul className="space-y-1">
            {shownBuilds.map((b: Build) => <BuildRow key={b.id} b={b} compatible={b.target === active?.buildTarget} activeId={activeId} />)}
          </ul>
        ) : (
          <p className="border border-dashed border-border p-3 text-center text-[0.7rem] text-muted-foreground">Aucun build ne correspond à ces filtres.</p>
        )}
        {(installs ?? []).length > 0 && (
          <div className="mt-2 space-y-1.5 border-t border-border pt-2">
            <p className="eyebrow">Installations en cours</p>
            {(installs ?? []).map((j: InstallJob) => (
              <div key={j.deviceId} className="space-y-0.5">
                <p className="flex items-center justify-between text-[0.65rem]">
                  <span className="truncate">{list.find((d: FleetDevice) => d.id === j.deviceId)?.short ?? j.deviceId} ← <span className="font-mono">{j.version}</span></span>
                  <span className="font-mono">{Math.round(j.progress)} %</span>
                </p>
                <Bar value={j.progress} tone={j.warning ? 'warning' : 'info'} />
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 flex items-center gap-1 text-[0.62rem] text-muted-foreground"><CheckCircle2 className="h-3 w-3 text-success" aria-hidden />Contrôle auto version/env à chaque installation.</p>
      </section>
    </>
  );
}
