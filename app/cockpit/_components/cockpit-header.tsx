'use client';

import {
  ChevronLeft, ChevronRight, CircleCheck, Columns2, Eraser, TerminalSquare, AppWindow, Globe2, Layers, MapPin, MonitorSmartphone, Play, RectangleHorizontal,
  RectangleVertical, RotateCcw, Server, ShieldAlert, ShieldOff, Signal, Smartphone, Square, TriangleAlert, User, Wifi, WifiOff, XCircle,
} from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { EXPECTED_VERSION } from '@/lib/mock-fleet';
import { GEOS } from '@/lib/mock-content';
import { NETWORK_LABEL } from '@/lib/store-core';
import type { Consent, Env, FleetDevice, GeoCode, Network, Orientation, RunMode, TestAccount, TestCase } from '@/lib/qa-types';
import { ConformityBadge, StatusPill, VerdictBadge } from '@/components/qa/status';
import { Kbd, Segmented, ToggleBtn } from './ui';

const qa = useQa.getState;

const OFFER_LABEL: Record<string, string> = { Free: 'Gratuit', Premium: 'Premium', 'Premium+': 'Premium+', Famille: 'Famille' };
const STATE_LABEL: Record<TestAccount['state'], string> = { actif: 'actif', expire: 'expiré', attente_reset: 'attente reset' };

function RecapItem({ icon: Icon, label, value, warn }: { icon: typeof Smartphone; label: string; value: string; warn?: boolean }) {
  return (
    <span className={`inline-flex min-w-0 items-center gap-1.5 border px-2 py-0.5 text-[0.7rem] ${warn ? 'border-warning/50 bg-warning/10' : 'border-border bg-background'}`}>
      <Icon className={`h-3 w-3 shrink-0 ${warn ? 'text-warning' : 'text-muted-foreground'}`} aria-hidden />
      <span className="text-muted-foreground">{label}</span>
      <span className="truncate font-mono text-foreground">{value}</span>
    </span>
  );
}

export default function CockpitHeader() {
  const s = useQa(useShallow((st) => ({
    env: st.env, mode: st.mode, accountId: st.accountId, accounts: st.accounts, tests: st.tests, currentTestId: st.currentTestId,
    activeDeviceId: st.activeDeviceId, twinDeviceId: st.twinDeviceId, fleet: st.fleet, orientation: st.orientation, network: st.network,
    geo: st.geo, consent: st.consent, drmBypass: st.drmBypass, launched: st.app.launched, queueLen: st.queue.length,
  })));

  const fleet = s.fleet ?? [];
  const device = fleet.find((d: FleetDevice) => d.id === s.activeDeviceId) ?? fleet[0];
  const account = (s.accounts ?? []).find((a: TestAccount) => a.id === s.accountId);
  const tests = s.tests ?? [];
  const testIdx = Math.max(0, tests.findIndex((t: TestCase) => t.id === s.currentTestId));
  const test = tests[testIdx];
  const rotatable = device?.frame === 'phone' || device?.frame === 'tablet';
  const installed = device?.installedBuild ?? null;
  const conform = installed === EXPECTED_VERSION;
  const geoLabel = GEOS.find((g) => g.code === s.geo)?.label ?? s.geo;

  const readiness = !installed
    ? { tone: 'danger' as const, icon: XCircle, label: 'Aucun build installé' }
    : !conform
      ? { tone: 'warning' as const, icon: TriangleAlert, label: 'Build non conforme' }
      : s.network === 'offline'
        ? { tone: 'warning' as const, icon: WifiOff, label: `Hors ligne · ${s.queueLen} en file` }
        : s.env === 'PROD'
          ? { tone: 'danger' as const, icon: ShieldAlert, label: 'Attention : env PROD' }
          : { tone: 'success' as const, icon: CircleCheck, label: 'Prêt à lancer' };

  return (
    <section aria-label="Contexte de test" className="border-b border-border bg-card no-print">
      {/* En-tête persistant */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-border px-3 py-1.5">
        <Segmented<Env> label="Environnement" value={s.env} onChange={(v: Env) => qa().setEnv(v)}
          options={[{ value: 'PREPROD', label: 'PRÉPROD', icon: Server }, { value: 'PROD', label: 'Prod', icon: ShieldAlert }]} />

        <span className="inline-flex items-center gap-1.5">
          <span className="border border-info/40 bg-info/10 px-1.5 py-0.5 font-mono text-[0.68rem] text-info" title="Version de la campagne">{EXPECTED_VERSION.replace('-rc3', '')}</span>
          <ConformityBadge installed={installed} />
        </span>

        <label className="inline-flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
          <User className="h-3.5 w-3.5" aria-hidden />
          <span className="sr-only">Compte de test</span>
          <select className="field max-w-[230px] font-mono" value={s.accountId} onChange={(e) => qa().setAccount(e.target.value)} aria-label="Compte de test">
            {(s.accounts ?? []).map((a: TestAccount) => (
              <option key={a.id} value={a.id}>{a.email} · {OFFER_LABEL[a.offer] ?? a.offer} · {STATE_LABEL[a.state]}</option>
            ))}
          </select>
        </label>

        <div className="inline-flex min-w-0 items-center gap-1" aria-label="Test courant">
          <button type="button" className="btn-icon" onClick={() => qa().stepTest(-1)} aria-label="Test précédent" disabled={testIdx <= 0}><ChevronLeft className="h-3.5 w-3.5" /></button>
          <span className="whitespace-nowrap text-xs font-medium">Test {testIdx + 1}/{tests.length}</span>
          <span className="hidden max-w-[280px] truncate text-[0.7rem] text-muted-foreground 2xl:inline" title={test?.title}>
            <span className="font-mono text-foreground">{test?.key}</span> · {test?.title}
          </span>
          {test && <VerdictBadge v={test.verdict} />}
          <button type="button" className="btn-icon" onClick={() => qa().stepTest(1)} aria-label="Test suivant" disabled={testIdx >= tests.length - 1}><ChevronRight className="h-3.5 w-3.5" /></button>
        </div>

        <div className="inline-flex items-center gap-1.5">
          <Segmented<RunMode> label="Mode d’exécution" value={s.mode} onChange={(v: RunMode) => qa().setMode(v)}
            options={[{ value: 'simple', label: 'Simple', icon: Square }, { value: 'parallele', label: 'Parallèle', icon: Layers }, { value: 'jumeaux', label: 'Jumeaux', icon: Columns2 }]} />
          {s.mode === 'jumeaux' && (
            <select className="field max-w-[170px]" value={s.twinDeviceId} onChange={(e) => qa().setTwinDevice(e.target.value)} aria-label="Device jumeau">
              {fleet.filter((d: FleetDevice) => d.id !== s.activeDeviceId).map((d: FleetDevice) => (
                <option key={d.id} value={d.id} disabled={d.status === 'hors_ligne'}>{d.short}{d.status === 'hors_ligne' ? ' (hors ligne)' : ''}</option>
              ))}
            </select>
          )}
        </div>

        <button type="button" onClick={() => qa().setOverlay('cli')} className="btn ml-auto font-mono" aria-label="Ouvrir le CLI">
          <TerminalSquare className="h-3 w-3" aria-hidden />CLI <Kbd k="Ctrl" /><Kbd k="K" />
        </button>
        <button type="button" onClick={() => qa().setOverlay('help')} className="btn-icon" aria-label="Raccourcis clavier" title="Raccourcis ( ? )">?</button>
      </div>

      {/* Récap pré-lancement */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border px-3 py-1.5">
        <span className="eyebrow mr-1">Récap pré-lancement</span>
        <RecapItem icon={MonitorSmartphone} label="Device" value={device?.name ?? '—'} />
        <RecapItem icon={Smartphone} label="OS" value={`${device?.os ?? ''} ${device?.osVersion ?? ''}${device?.browser ? ` · ${device.browser}` : ''}`} />
        <RecapItem icon={Layers} label="Build" value={installed ?? 'aucun'} warn={!conform} />
        <RecapItem icon={s.network === 'offline' ? WifiOff : Signal} label="Réseau" value={NETWORK_LABEL[s.network] ?? s.network} warn={s.network === 'offline'} />
        <RecapItem icon={MapPin} label="Géoloc" value={`${s.geo} · ${geoLabel}`} warn={s.geo !== 'FR'} />
        <RecapItem icon={User} label="Compte" value={`${account?.offer ?? '—'} · ${account?.email?.split('@')?.[0] ?? ''}`} warn={account?.state !== 'actif'} />
        <StatusPill tone={readiness.tone} icon={readiness.icon} label={readiness.label} />
        <span className="ml-auto" />
        {s.launched ? (
          <StatusPill tone="info" icon={AppWindow} label="App TF1+ lancée" />
        ) : (
          <button type="button" className="btn-primary" onClick={() => qa().launchApp(false)} disabled={!installed}>
            <Play className="h-3 w-3" aria-hidden />Lancer l’app
          </button>
        )}
      </div>

      {/* Barre d'options */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-1.5">
        <div className="inline-flex items-center gap-1">
          <Segmented<Orientation> label="Orientation" value={s.orientation} onChange={(v: Orientation) => qa().setOrientation(v)}
            options={[{ value: 'portrait', label: 'Portrait', icon: RectangleVertical, disabled: !rotatable }, { value: 'paysage', label: 'Paysage', icon: RectangleHorizontal, disabled: !rotatable }]} />
          <Kbd k="R" />
        </div>
        <div className="inline-flex items-center gap-1">
          <Segmented<Network> label="Réseau simulé" value={s.network} onChange={(v: Network) => qa().setNetwork(v)}
            options={[{ value: 'wifi', label: 'Wi-Fi', icon: Wifi }, { value: '4g', label: '4G', icon: Signal }, { value: '3g', label: '3G', icon: Signal }, { value: 'offline', label: 'Hors ligne', icon: WifiOff }]} />
          <Kbd k="N" /><Kbd k="O" />
        </div>
        <label className="inline-flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
          <Globe2 className="h-3.5 w-3.5" aria-hidden />Géoloc <span className="border border-warning/50 px-1 text-[0.6rem] text-warning">bêta</span>
          <select className="field" value={s.geo} onChange={(e) => qa().setGeo(e.target.value as GeoCode)} aria-label="Géolocalisation simulée">
            {GEOS.map((g) => <option key={g.code} value={g.code}>{g.code} — {g.label}</option>)}
          </select>
        </label>
        <Segmented<Consent> label="Consentement" value={s.consent} onChange={(v: Consent) => qa().setConsent(v)}
          options={[{ value: 'accept', label: 'Accepter' }, { value: 'refuse', label: 'Refuser' }, { value: 'deleted', label: 'Supprimer', title: 'Supprimer le consentement (affiche la CMP)' }]} />
        <ToggleBtn pressed={s.drmBypass} onClick={() => qa().toggleDrm()} icon={ShieldOff} label="Bypass DRM" tone="warning" title="Contourner l’erreur DRM des box (preprod uniquement)" />
        <div className="ml-auto inline-flex items-center gap-1.5">
          <button type="button" className="btn" onClick={() => qa().launchApp(true)} disabled={!installed}><RotateCcw className="h-3 w-3" aria-hidden />Relancer (cold start)</button>
          <button type="button" className="btn" onClick={() => qa().clearCache()}><Eraser className="h-3 w-3" aria-hidden />Vider le cache</button>
        </div>
      </div>
    </section>
  );
}
