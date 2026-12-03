'use client';

import { ChevronDown, Ellipsis, Eraser, Radio, RotateCcw, SlidersHorizontal, Tv } from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { GEOS } from '@/lib/mock-content';
import { NETWORK_LABEL } from '@/lib/store-core';
import type { Consent, Env, FleetDevice, GeoCode, Network, Orientation, RunMode } from '@/lib/qa-types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const qa = useQa.getState;
type Option = { value: string; label: string; disabled?: boolean };
function Choice({ id, label, value, options, change }: { id: string; label: string; value: string; options: Option[]; change: (v: string) => void }) {
  return <Select value={value} onValueChange={change}>
    <SelectTrigger aria-label={label} title={label} data-testid={`${id}-trigger`} className={`h-8 w-auto min-w-0 max-w-44 gap-2 border-border bg-transparent px-2 py-0 text-xs ${value === 'PROD' ? 'text-danger' : ''}`}><SelectValue /></SelectTrigger>
    <SelectContent aria-label={label} data-qa-layer data-testid={`${id}-options`}>{options.map(o => <SelectItem key={o.value} value={o.value} disabled={o.disabled}>{o.label}</SelectItem>)}</SelectContent>
  </Select>;
}

function SessionFields({ prefix = '' }: { prefix?: string }) {
  const s = useQa(useShallow(st => ({ env: st.env, mode: st.mode, account: st.accountId, accounts: st.accounts, fleet: st.fleet, device: st.activeDeviceId, twin: st.twinDeviceId })));
  return <>
    <Choice id={prefix + 'environment'} label="Environnement" value={s.env} options={[{ value: 'PREPROD', label: 'PRÉPROD' }, { value: 'PROD', label: 'PROD' }]} change={v => qa().setEnv(v as Env)} />
    <Choice id={prefix + 'mode'} label="Mode d’exécution" value={s.mode} options={[{ value: 'simple', label: 'Simple' }, { value: 'parallele', label: 'Parallèle' }, { value: 'jumeaux', label: 'Jumeaux' }]} change={v => qa().setMode(v as RunMode)} />
    {s.mode === 'jumeaux' && <Choice id={prefix + 'twin'} label="Device jumeau" value={s.twin} change={v => qa().setTwinDevice(v)} options={s.fleet.filter(d => d.id !== s.device).map(d => ({ value: d.id, label: d.short, disabled: d.status === 'hors_ligne' }))} />}
    <Choice id={prefix + 'account'} label="Compte de test" value={s.account} change={v => qa().setAccount(v)} options={s.accounts.map(a => ({ value: a.id, label: `${a.email} · ${a.offer === 'Free' ? 'Gratuit' : a.offer} · ${{ actif: 'actif', expire: 'expiré', attente_reset: 'attente reset' }[a.state]}` }))} />
  </>;
}

export function SessionControls() {
  const env = useQa(s => s.env);
  return <><div className="hidden min-w-0 items-center gap-1.5 lg:flex"><SessionFields /></div>
    <div className="lg:hidden"><Popover><PopoverTrigger asChild><button type="button" className={`btn ${env === 'PROD' ? 'text-danger' : ''}`} data-testid="session-trigger">{env === 'PROD' ? 'PROD' : 'Session'} <ChevronDown size={13} /></button></PopoverTrigger>
      <PopoverContent align="start" aria-label="Session de test" data-qa-layer data-testid="session-panel" className="grid w-64 gap-2"><p className="eyebrow">Session de test</p><SessionFields prefix="compact-" /></PopoverContent>
    </Popover></div></>;
}

export function Conditions({ device }: { device: FleetDevice }) {
  const s = useQa(useShallow(st => ({ orientation: st.orientation, network: st.network, geo: st.geo, consent: st.consent, drm: st.drmBypass })));
  const rotate = device.frame === 'phone' || device.frame === 'tablet';
  const deviations = [s.network !== 'wifi' && NETWORK_LABEL[s.network], s.geo !== 'FR' && s.geo, rotate && s.orientation === 'paysage' && 'Paysage', s.consent !== 'accept' && (s.consent === 'refuse' ? 'CMP refusée' : 'CMP supprimée'), s.drm && 'DRM'].filter(Boolean).join(' · ');
  return <Popover><PopoverTrigger asChild><button type="button" className="btn studio-tool" data-testid="conditions-trigger" title={deviations || 'Conditions de test'}>
    <SlidersHorizontal size={14} aria-hidden /><span>Conditions</span>{deviations && <span className="max-w-28 truncate text-info max-sm:sr-only">{deviations}</span>}
  </button></PopoverTrigger><PopoverContent align="end" aria-label="Conditions de test" data-qa-layer data-testid="conditions-panel" className="studio-popover space-y-3">
    <p className="eyebrow">Conditions de test</p>
    <label>Orientation<select data-testid="condition-orientation" disabled={!rotate} value={s.orientation} onChange={e => qa().setOrientation(e.target.value as Orientation)}><option value="portrait">Portrait</option><option value="paysage">Paysage</option></select></label>
    <label>Réseau simulé<select data-testid="condition-network" value={s.network} onChange={e => qa().setNetwork(e.target.value as Network)}>{Object.entries(NETWORK_LABEL).map(([k,v]) => <option value={k} key={k}>{v}</option>)}</select></label>
    <label>Géolocalisation simulée<select data-testid="condition-geo" value={s.geo} onChange={e => qa().setGeo(e.target.value as GeoCode)}>{GEOS.map(g => <option key={g.code} value={g.code}>{g.code} · {g.label}</option>)}</select></label>
    <label>Consentement CMP<select data-testid="condition-cmp" value={s.consent} onChange={e => qa().setConsent(e.target.value as Consent)}><option value="accept">Accepter</option><option value="refuse">Refuser</option><option value="deleted">Supprimer</option></select></label>
    <label>Bypass DRM<input type="checkbox" checked={s.drm} onChange={() => qa().toggleDrm()} /></label>
  </PopoverContent></Popover>;
}

export function TechnicalActions({ installed }: { installed: boolean }) {
  const dump = useQa(s => s.dump);
  return <DropdownMenu><DropdownMenuTrigger asChild><button type="button" data-testid="actions-trigger" className="btn studio-tool" aria-label="Actions"><Ellipsis size={16} aria-hidden /><span className="max-sm:sr-only">Actions</span></button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" aria-label="Actions techniques" data-qa-layer data-testid="actions-menu">
      <DropdownMenuLabel>Application</DropdownMenuLabel>
      <DropdownMenuItem disabled={!installed} onSelect={() => qa().launchApp(true)}><RotateCcw size={14} className="mr-2" />Relancer (cold start)</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => qa().clearCache()}><Eraser size={14} className="mr-2" />Vider le cache</DropdownMenuItem>
      <DropdownMenuSeparator /><DropdownMenuLabel>Capture en direct</DropdownMenuLabel>
      <DropdownMenuCheckboxItem checked={dump.web} onSelect={e => e.preventDefault()} onCheckedChange={() => qa().toggleDump('web')}><Radio size={14} className="mr-2" />Dump Live Web</DropdownMenuCheckboxItem>
      <DropdownMenuCheckboxItem checked={dump.tv} onSelect={e => e.preventDefault()} onCheckedChange={() => qa().toggleDump('tv')}><Tv size={14} className="mr-2" />Dump Live TV</DropdownMenuCheckboxItem>
    </DropdownMenuContent></DropdownMenu>;
}
