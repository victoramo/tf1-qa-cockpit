'use client';

import { ListFilter } from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { ALL_TRACKS } from '@/lib/store-core';
import type { HitFilter } from '@/lib/store-types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

export default function HitFilters({ channels, sessions, counts }: { channels: string[]; sessions: string[]; counts: Record<HitFilter, number> }) {
  const s = useQa(useShallow(st => ({ kind: st.hitFilter, tracks: st.tracks, ours: st.oursOnly, channel: st.channelFilter, session: st.sessionFilter })));
  const qa = useQa.getState;
  const total = [s.kind !== 'all', s.tracks.length !== ALL_TRACKS.length, s.ours, s.channel !== 'all', s.session !== 'all'].filter(Boolean).length;
  const reset = () => {
    qa().setHitFilter('all'); qa().setChannelFilter('all'); qa().setSessionFilter('all');
    if (s.ours) qa().toggleOursOnly();
    ALL_TRACKS.forEach(t => { if (!s.tracks.includes(t)) qa().toggleTrack(t); });
  };
  return <Popover><PopoverTrigger asChild><button type="button" className="btn studio-tool" data-testid="filters-trigger" aria-label={`Filtres (${total})`}>
    <ListFilter size={14} aria-hidden />Filtres{total > 0 && <span className="bg-secondary px-1.5 font-mono text-info">{total}</span>}
  </button></PopoverTrigger><PopoverContent align="end" data-testid="filters-panel" data-qa-layer aria-label="Filtres des hits" className="studio-popover space-y-3">
    <div className="flex items-center justify-between"><p className="eyebrow">Filtres des hits</p><button type="button" className="text-xs text-info underline disabled:opacity-50" disabled={!total} onClick={reset}>Réinitialiser</button></div>
    <label>Type de hit<select data-testid="hit-kind" value={s.kind} onChange={e => qa().setHitFilter(e.target.value as HitFilter)}><option value="all">Tous ({counts.all})</option><option value="data">Data ({counts.data})</option><option value="pub">Pub ({counts.pub})</option></select></label>
    <fieldset className="grid grid-cols-2 gap-2"><legend className="mb-1.5 text-xs text-muted-foreground">Pistes</legend>{ALL_TRACKS.map(t => <label key={t} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={s.tracks.includes(t)} onChange={() => qa().toggleTrack(t)} />{t}</label>)}</fieldset>
    <label>Chaîne<select data-testid="hit-channel" value={s.channel} onChange={e => qa().setChannelFilter(e.target.value)}><option value="all">Toutes</option>{channels.map(c => <option key={c}>{c}</option>)}</select></label>
    <label>Session<select data-testid="hit-session" value={s.session} onChange={e => qa().setSessionFilter(e.target.value)}><option value="all">Toutes</option>{sessions.map(x => <option key={x}>{x}</option>)}</select></label>
    <label>Nos hits uniquement<input type="checkbox" checked={s.ours} onChange={() => qa().toggleOursOnly()} /></label>
  </PopoverContent></Popover>;
}
