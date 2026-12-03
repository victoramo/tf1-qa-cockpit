import {
  Ban, BatteryFull, BatteryLow, BatteryMedium, CheckCircle2, CircleDashed, CircleDot, Clock, Loader2, PackageCheck, PlugZap,
  Rocket, ShieldAlert, TriangleAlert, WifiOff, XCircle, type LucideIcon,
} from 'lucide-react';
import type { BuildStatus, DeviceStatus, ServiceStatus, Verdict } from '@/lib/qa-types';
import { EXPECTED_VERSION } from '@/lib/mock-fleet';

export type Tone = 'success' | 'danger' | 'warning' | 'info' | 'muted' | 'pub' | 'data';

export const TONE_CLASS: Record<Tone, string> = {
  success: 'border-transparent bg-[var(--badge-success)] text-success',
  danger: 'border-transparent bg-[var(--badge-danger)] text-danger',
  warning: 'border-transparent bg-[var(--badge-warning)] text-warning',
  info: 'border-transparent bg-[var(--badge-info)] text-info',
  muted: 'border-border bg-muted text-muted-foreground',
  pub: 'border-pub/40 bg-pub/10 text-pub',
  data: 'border-data/40 bg-data/10 text-data',
};

export function StatusPill({ tone, icon: Icon, label, title, spin }: { tone: Tone; icon: LucideIcon; label: string; title?: string; spin?: boolean }) {
  return (
    <span title={title ?? label} className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap border px-1.5 py-0.5 text-[0.68rem] font-medium leading-none ${TONE_CLASS[tone]}`}>
      <Icon className={`h-3 w-3 ${spin ? 'animate-spin' : ''}`} aria-hidden />
      {label}
    </span>
  );
}

const VERDICT: Record<Verdict, { tone: Tone; icon: LucideIcon; label: string }> = {
  PASS: { tone: 'success', icon: CheckCircle2, label: 'PASS' },
  FAIL: { tone: 'danger', icon: XCircle, label: 'FAIL' },
  BLOQUE: { tone: 'warning', icon: Ban, label: 'Bloqué' },
  A_FAIRE: { tone: 'muted', icon: CircleDashed, label: 'À faire' },
};
export const verdictMeta = (v: Verdict) => VERDICT[v] ?? VERDICT.A_FAIRE;
export function VerdictBadge({ v }: { v: Verdict }) {
  const m = verdictMeta(v);
  return <StatusPill tone={m.tone} icon={m.icon} label={m.label} />;
}

const DEVICE: Record<DeviceStatus, { tone: Tone; icon: LucideIcon; label: string }> = {
  dispo: { tone: 'success', icon: CircleDot, label: 'Dispo' },
  en_test: { tone: 'info', icon: Loader2, label: 'En test' },
  hors_ligne: { tone: 'muted', icon: WifiOff, label: 'Hors ligne' },
};
export function DeviceStatusBadge({ s }: { s: DeviceStatus }) {
  const m = DEVICE[s] ?? DEVICE.dispo;
  return <StatusPill tone={m.tone} icon={m.icon} label={m.label} />;
}

const BUILD: Record<BuildStatus, { tone: Tone; icon: LucideIcon; label: string }> = {
  en_cours: { tone: 'info', icon: Loader2, label: 'En cours' },
  livre: { tone: 'data', icon: PackageCheck, label: 'Livré' },
  en_test: { tone: 'info', icon: Clock, label: 'En test' },
  bloque: { tone: 'warning', icon: Ban, label: 'Bloqué' },
  go_prod: { tone: 'success', icon: Rocket, label: 'Go prod' },
  no_go: { tone: 'danger', icon: XCircle, label: 'No go' },
};
export const buildMeta = (s: BuildStatus) => BUILD[s] ?? BUILD.livre;
export function BuildStatusBadge({ s }: { s: BuildStatus }) {
  const m = buildMeta(s);
  return <StatusPill tone={m.tone} icon={m.icon} label={m.label} />;
}

const SERVICE: Record<ServiceStatus, { tone: Tone; icon: LucideIcon; label: string }> = {
  ok: { tone: 'success', icon: CheckCircle2, label: 'Opérationnel' },
  degrade: { tone: 'warning', icon: TriangleAlert, label: 'Dégradé' },
  ko: { tone: 'danger', icon: XCircle, label: 'Indisponible' },
};
export const serviceMeta = (s: ServiceStatus) => SERVICE[s] ?? SERVICE.ok;
export function ServiceBadge({ s }: { s: ServiceStatus }) {
  const m = serviceMeta(s);
  return <StatusPill tone={m.tone} icon={m.icon} label={m.label} />;
}

export function ConformityBadge({ installed }: { installed: string | null }) {
  if (!installed) return <StatusPill tone="muted" icon={PlugZap} label="Aucun build" />;
  return installed === EXPECTED_VERSION
    ? <StatusPill tone="success" icon={CheckCircle2} label="Conforme" title={`Build attendu ${EXPECTED_VERSION}`} />
    : <StatusPill tone="warning" icon={ShieldAlert} label="Non conforme" title={`Installé ${installed} · attendu ${EXPECTED_VERSION}`} />;
}

export function BatteryBadge({ level }: { level: number | null }) {
  if (level === null || level === undefined) return <span className="text-[0.68rem] text-muted-foreground">Secteur / remote</span>;
  const low = level < 20;
  const Icon = low ? BatteryLow : level < 60 ? BatteryMedium : BatteryFull;
  return <StatusPill tone={low ? 'danger' : 'muted'} icon={Icon} label={`${level} %${low ? ' · faible' : ''}`} title={low ? 'Batterie inférieure à 20 %' : 'Batterie'} />;
}
