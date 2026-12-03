'use client';

import Link from 'next/link';
import { memo, useMemo, useState } from 'react';
import { ChevronDown, Download, Globe2, History, MonitorPlay, Search, Smartphone, Tablet, Tv, Zap, type LucideIcon } from 'lucide-react';
import { ranked } from '@/lib/audience';
import AudienceCard from './audience-card';
import { useQa } from '@/lib/qa-store';
import { EXPECTED_VERSION } from '@/lib/mock-fleet';
import type { Build, DeviceStatus, FleetDevice, FrameKind, Platform, QaProfile, UsageEntry } from '@/lib/qa-types';
import { BatteryBadge, ConformityBadge, DeviceStatusBadge } from '@/components/qa/status';

const FRAME_ICON: Record<FrameKind, LucideIcon> = { phone: Smartphone, tablet: Tablet, web: Globe2, tv: Tv };
const GROUPS: { platform: Platform; label: string; desc: string }[] = [
  { platform: 'mobile', label: 'Mobile & tablette', desc: 'Réel physique · réel remote (BrowserStack) · simulé' },
  { platform: 'web', label: 'Web', desc: 'Local · remote (BrowserStack) · Player Sample' },
  { platform: 'tv', label: 'IPTV / TV', desc: 'Box FAI · AppleTV · FireTV · Chromecast · TV connectées (Wizads) · 4 box Witbe' },
];
const PROFILES: (QaProfile | 'Tous')[] = ['Tous', 'Data', 'Pub', 'Player', 'Fonctionnel'];
const STATUSES: { v: DeviceStatus | 'tous'; label: string }[] = [
  { v: 'tous', label: 'Tous statuts' }, { v: 'dispo', label: 'Dispo' }, { v: 'en_test', label: 'En test' }, { v: 'hors_ligne', label: 'Hors ligne' },
];
const TARGETS: { v: Platform | 'tous'; label: string }[] = [
  { v: 'tous', label: 'Toutes cibles' }, { v: 'mobile', label: 'Mobile & tablette' }, { v: 'web', label: 'Web' }, { v: 'tv', label: 'IPTV / TV' },
];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`border px-2 py-1 text-xs transition-colors ${active ? 'border-primary bg-primary/15 text-foreground' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}>
      {children}
    </button>
  );
}

const FleetCard = memo(function FleetCard({ id }: { id: string }) {
  const d = useQa((s) => s.fleet.find((x: FleetDevice) => x.id === id));
  const install = useQa((s) => s.installs.find((i) => i.deviceId === id));
  const target = useQa((s) => s.builds.find((b: Build) => b.target === d?.buildTarget && b.version === EXPECTED_VERSION));
  const toggleKeepAlive = useQa((s) => s.toggleKeepAlive);
  const startInstall = useQa((s) => s.startInstall);
  const [open, setOpen] = useState(false);
  if (!d) return null;
  const Icon = FRAME_ICON[d.frame] ?? Smartphone;
  const offline = d.status === 'hors_ligne';
  const conform = d.installedBuild === EXPECTED_VERSION;
  const lowBattery = d.battery !== null && d.battery < 20;

  return (
    <article className={`panel flex flex-col shadow-sm transition-shadow hover:shadow-md ${lowBattery ? 'border-l-4 border-l-danger' : ''} ${offline ? 'opacity-80' : ''}`} aria-label={d.name}>
      <div className="flex items-start gap-3 p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-primary/15 text-primary"><Icon className="h-4 w-4" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={d.name}>{d.name}</p>
          <p className="truncate text-[0.7rem] text-muted-foreground">{d.kind}</p>
        </div>
        <DeviceStatusBadge s={d.status} />
      </div>

      <div className="space-y-2 px-3 pb-3 text-xs">
        <p className="truncate font-mono text-[0.7rem] text-muted-foreground" title={d.location}>
          {d.os} {d.osVersion}{d.browser ? ` · ${d.browser}` : ''} · {d.location}
        </p>
        <div className="flex items-center justify-between gap-2">
          <BatteryBadge level={d.battery} />
          <div className="flex flex-wrap justify-end gap-1">
            {d.profiles.map((p: QaProfile) => <span key={p} className="border border-border px-1 text-[0.62rem] text-muted-foreground">{p}</span>)}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
          <div className="min-w-0 font-mono text-[0.7rem]">
            <p className={conform ? 'text-foreground' : 'text-danger'}>Installé {d.installedBuild ?? '—'}</p>
            <p className="text-muted-foreground">Attendu {EXPECTED_VERSION}</p>
          </div>
          <ConformityBadge installed={d.installedBuild} />
        </div>
        {install && (
          <div className="space-y-1" aria-live="polite">
            <div className="flex justify-between text-[0.7rem]"><span>Installation {install.version}</span><span className="font-mono">{install.progress} %</span></div>
            <div className="h-1 bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${install.progress}%` }} /></div>
          </div>
        )}
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border px-3 py-2">
        <button type="button" role="switch" aria-checked={d.keepAlive} onClick={() => toggleKeepAlive(d.id)} disabled={offline}
          className="flex items-center gap-1.5 text-[0.7rem] text-muted-foreground hover:text-foreground disabled:opacity-50" title="Garder le device UP sans interaction">
          <span className={`relative h-3.5 w-7 border transition-colors ${d.keepAlive ? 'border-success bg-success/30' : 'border-border bg-muted'}`}>
            <span className={`absolute top-0.5 h-2 w-2 transition-all ${d.keepAlive ? 'left-[0.95rem] bg-success' : 'left-0.5 bg-muted-foreground'}`} />
          </span>
          <Zap className="h-3 w-3" aria-hidden /> Keep-Alive {d.keepAlive ? 'ON' : 'OFF'}
        </button>
        <div className="ml-auto flex gap-1">
          {!conform && !offline && (
            <button type="button" className="btn px-2" disabled={!target || !!install} onClick={() => target && startInstall(d.id, target.id)} title={target ? `Installer ${target.version} (${target.channel})` : 'Aucun build attendu pour cette cible'}>
              <Download className="h-3 w-3" aria-hidden /> rc3
            </button>
          )}
          <button type="button" className="btn px-2" aria-expanded={open} onClick={() => setOpen(!open)}>
            <History className="h-3 w-3" aria-hidden /> <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
            <span className="sr-only">Historique</span>
          </button>
          {offline ? (
            <span className="btn cursor-not-allowed px-2 opacity-50" aria-disabled="true"><MonitorPlay className="h-3 w-3" aria-hidden /> Cockpit</span>
          ) : (
            <Link href={`/cockpit?device=${d.id}`} className="btn px-2"><MonitorPlay className="h-3 w-3" aria-hidden /> Cockpit</Link>
          )}
        </div>
      </div>
      {open && (
        <ul className="space-y-1 border-t border-border bg-muted/40 px-3 py-2">
          {d.history.length === 0 && <li className="text-[0.7rem] text-muted-foreground">Aucun historique.</li>}
          {d.history.map((h: UsageEntry, i: number) => (
            <li key={`${h.when}-${i}`} className="grid grid-cols-[70px_1fr] gap-2 text-[0.7rem]">
              <span className="font-mono text-muted-foreground">{h.when}</span>
              <span><span className="text-foreground">{h.what}</span> <span className="text-muted-foreground">· {h.who}</span></span>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
});

export default function FleetBoard() {
  const fleet = useQa((s) => s.fleet);
  const [profile, setProfile] = useState<QaProfile | 'Tous'>('Tous');
  const [status, setStatus] = useState<DeviceStatus | 'tous'>('tous');
  const [target, setTarget] = useState<Platform | 'tous'>('tous');
  const [nonConform, setNonConform] = useState(false);
  const [query, setQuery] = useState('');

  const deadline=useQa(s=>s.deadline),audience=useQa(s=>s.audience);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (deadline?ranked(fleet,audience):fleet).filter((d: FleetDevice) =>
      (profile === 'Tous' || d.profiles.includes(profile))
      && (status === 'tous' || d.status === status)
      && (target === 'tous' || d.platform === target)
      && (!nonConform || d.installedBuild !== EXPECTED_VERSION)
      && (!q || `${d.name} ${d.kind} ${d.os} ${d.osVersion} ${d.browser ?? ''} ${d.location}`.toLowerCase().includes(q)));
  }, [fleet, profile, status, target, nonConform, query, deadline, audience]);

  const lowBattery = (fleet ?? []).filter((d: FleetDevice) => d.battery !== null && d.battery < 20).length;

  return (
    <section id="flotte" className="scroll-mt-16 space-y-4" aria-labelledby="flotte-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Flotte & supervision multi-devices</p>
          <h3 id="flotte-title" className="text-lg font-light">{filtered.length} / {fleet?.length ?? 0} devices · <span className={lowBattery ? 'text-danger' : ''}>{lowBattery} batterie(s) &lt; 20 %</span></h3>
        </div>
        <label className="relative w-full max-w-xs">
          <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <span className="sr-only">Rechercher un device</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher (modèle, OS, navigateur…)" className="field h-8 w-full pl-7" />
        </label>
      </div>

      <AudienceCard />
      <div className="panel flex flex-wrap items-center gap-x-4 gap-y-2 p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Profil QA">
          <span className="eyebrow mr-1">Profil</span>
          {PROFILES.map((p) => <Chip key={p} active={profile === p} onClick={() => setProfile(p)}>{p}</Chip>)}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Cible">
          <span className="eyebrow mr-1">Cible</span>
          {TARGETS.map((t) => <Chip key={t.v} active={target === t.v} onClick={() => setTarget(t.v)}>{t.label}</Chip>)}
        </div>
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Statut">
          <span className="eyebrow mr-1">Statut</span>
          {STATUSES.map((st) => <Chip key={st.v} active={status === st.v} onClick={() => setStatus(st.v)}>{st.label}</Chip>)}
        </div>
        <Chip active={nonConform} onClick={() => setNonConform(!nonConform)}>Non conformes uniquement</Chip>
      </div>

      {filtered.length === 0 && (
        <p className="panel p-8 text-center text-sm text-muted-foreground">Aucun device ne correspond aux filtres sélectionnés.</p>
      )}
      {GROUPS.map((g) => {
        const list = filtered.filter((d: FleetDevice) => d.platform === g.platform);
        if (!list.length) return null;
        return (
          <div key={g.platform} className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <h4 className="text-sm font-medium">{g.label}</h4>
              <span className="font-mono text-xs text-muted-foreground">{list.length}</span>
              <span className="text-xs text-muted-foreground">· {g.desc}</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {list.map((d: FleetDevice) => <FleetCard key={d.id} id={d.id} />)}
            </div>
          </div>
        );
      })}
    </section>
  );
}
