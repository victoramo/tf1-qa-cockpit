'use client';

import { memo, useMemo } from 'react';
import {
  AlertTriangle, BarChart3, CheckCircle2, Clock, Copy, Eraser, Megaphone, Pause, Play, Search, ShieldCheck, ShieldX, Star, Terminal, XCircle,
} from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import HitFilters from './hit-filters';
import { REQUIRED_KEYS, hitHeaders, isAllowed, toCurl } from '@/lib/hit-factory';
import type { Hit, HitValue } from '@/lib/qa-types';
import type { HitView } from '@/lib/store-types';
import { StatusPill } from '@/components/qa/status';
import { Kbd, Segmented, copyText } from './ui';

const qa = useQa.getState;
const MAX_ROWS = 200;

function StatusBadge({ s }: { s: Hit['status'] }) {
  if (s === 'queued') return <StatusPill tone="warning" icon={Clock} label="En file" title="Hors ligne : hit mis en file d’attente" />;
  if (s === 403) return <StatusPill tone="danger" icon={XCircle} label="403" />;
  return <StatusPill tone="success" icon={CheckCircle2} label={String(s)} />;
}

export function AuditBadge({ hit }: { hit: Hit }) {
  if (!hit.ours) return <span className="text-[0.65rem] text-muted-foreground">Tiers · non audité</span>;
  if ((hit.missing?.length ?? 0) > 0) return <StatusPill tone="danger" icon={AlertTriangle} label={`manque : ${hit.missing.join(', ')}`} />;
  if (hit.envWarn) return <StatusPill tone="warning" icon={AlertTriangle} label="env ≠ preprod" />;
  return <StatusPill tone="success" icon={CheckCircle2} label="✓ Conforme" />;
}

const HitRow = memo(function HitRow({ hit, selected }: { hit: Hit; selected: boolean }) {
  const Kind = hit.kind === 'pub' ? Megaphone : BarChart3;
  return (
    <li>
      <button type="button" onClick={() => qa().selectHit(selected ? null : hit.id)} aria-pressed={selected}
        className={`hit-flash grid w-full grid-cols-[3.6rem_minmax(0,1fr)_auto] items-start gap-x-2 gap-y-0.5 border-b border-border px-2 py-1 text-left transition-colors ${selected ? 'bg-info/10 shadow-[inset_2px_0_0_hsl(var(--info))]' : 'hover:bg-accent'}`}>
        <span className="font-mono text-[0.65rem] text-muted-foreground">{hit.time}</span>
        <span className="min-w-0">
          <span className="flex items-center gap-1">
            <Kind className={`h-3 w-3 shrink-0 ${hit.kind === 'pub' ? 'text-pub' : 'text-data'}`} aria-label={hit.kind === 'pub' ? 'Pub' : 'Data'} />
            <span className="truncate font-mono text-[0.72rem] font-medium">{hit.event}</span>
            {hit.ours && <Star className="h-2.5 w-2.5 shrink-0 text-warning" aria-label="Nos hits" />}
            {hit.source !== 'cockpit' && <span className="border border-border px-1 text-[0.55rem] text-muted-foreground">{hit.source === 'dump-web' ? 'Dump Web' : 'Dump TV'}</span>}
          </span>
          <span className="block truncate text-[0.62rem] text-muted-foreground">{hit.vendor} · {hit.track} · {hit.device}</span>
        </span>
        <StatusBadge s={hit.status} />
        <span className="col-span-2 col-start-2 min-w-0 truncate"><AuditBadge hit={hit} /></span>
      </button>
    </li>
  );
});

function Val({ v }: { v: HitValue }) {
  if (typeof v === 'string') return <span className="text-success">&quot;{v}&quot;</span>;
  if (typeof v === 'number') return <span className="text-warning">{v}</span>;
  return <span className="text-pub">{String(v)}</span>;
}

function HitDetail({ hit, view }: { hit: Hit; view: HitView }) {
  const entries = Object.entries(hit.payload ?? {});
  const absent = (hit.missing ?? []).filter((k: string) => !(k in (hit.payload ?? {})));
  const required = hit.ours ? REQUIRED_KEYS[hit.kind] ?? [] : [];
  const headers = hitHeaders(hit);
  const curl = toCurl(hit);
  const allowed = isAllowed(hit.host);
  return (
    <div className="space-y-2 p-2">
      <div className="flex flex-wrap items-center gap-1">
        <span className="font-mono text-xs font-medium">{hit.name}</span>
        <StatusBadge s={hit.status} />
        <AuditBadge hit={hit} />
        <Segmented<HitView> className="ml-auto" label="Vue du hit" value={view} onChange={(x: HitView) => qa().setHitView(x)}
          options={[{ value: 'json', label: 'JSON' }, { value: 'table', label: 'Tableau' }, { value: 'raw', label: 'Brut' }]} />
      </div>

      {view === 'json' && (
        <pre className="overflow-x-auto border border-border bg-background p-2 font-mono text-[0.68rem] leading-relaxed">
          {'{'}
          {entries.map(([k, v]: [string, HitValue], i: number) => (
            <div key={k} className={hit.missing?.includes(k) ? 'bg-danger/15' : ''}>
              {'  '}<span className="text-data">&quot;{k}&quot;</span>: <Val v={v} />{i < entries.length - 1 || absent.length ? ',' : ''}
              {hit.missing?.includes(k) && <span className="text-danger">  ← manquant</span>}
            </div>
          ))}
          {absent.map((k: string) => <div key={k} className="bg-danger/15 text-danger">{'  '}&quot;{k}&quot;: — absent (clé requise)</div>)}
          {'}'}
        </pre>
      )}

      {view === 'table' && (
        <table className="w-full border border-border text-[0.68rem]">
          <thead><tr className="bg-muted text-left"><th className="px-1.5 py-1 font-medium">Clé</th><th className="px-1.5 py-1 font-medium">Valeur</th><th className="px-1.5 py-1 font-medium">Audit</th></tr></thead>
          <tbody>
            {[...entries.map(([k, v]: [string, HitValue]) => ({ k, v, present: true })), ...absent.map((k: string) => ({ k, v: null as HitValue, present: false }))].map((row: { k: string; v: HitValue; present: boolean }) => {
              const bad = hit.missing?.includes(row.k);
              return (
                <tr key={row.k} className={`border-t border-border ${bad ? 'bg-danger/10' : ''}`}>
                  <td className="px-1.5 py-0.5 font-mono text-data">{row.k}</td>
                  <td className="break-all px-1.5 py-0.5 font-mono">{row.present ? <Val v={row.v} /> : '—'}</td>
                  <td className="px-1.5 py-0.5">{bad ? <span className="inline-flex items-center gap-0.5 text-danger"><XCircle className="h-3 w-3" aria-hidden />Manquant</span> : required.includes(row.k) ? <span className="inline-flex items-center gap-0.5 text-success"><CheckCircle2 className="h-3 w-3" aria-hidden />Requis</span> : <span className="text-muted-foreground">Optionnel</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}

      {view === 'raw' && (
        <pre className="overflow-x-auto whitespace-pre-wrap break-all border border-border bg-background p-2 font-mono text-[0.68rem]">
          {`${hit.method} ${hit.url}\n${Object.entries(headers).map(([k, v]: [string, string]) => `${k}: ${v}`).join('\n')}\n\n${hit.method === 'POST' ? JSON.stringify(hit.payload ?? {}) : '(corps vide — paramètres dans l’URL)'}`}
        </pre>
      )}

      <div className="border border-border p-2">
        <div className="mb-1 flex flex-wrap items-center gap-1">
          <Terminal className="h-3.5 w-3.5 text-info" aria-hidden /><span className="eyebrow">Requête brute</span>
          {allowed ? <StatusPill tone="success" icon={ShieldCheck} label="Hôte dans l’allowlist" /> : <StatusPill tone="danger" icon={ShieldX} label="Hôte hors allowlist" />}
          <span className="ml-auto flex gap-1">
            <button type="button" className="btn" onClick={() => void copyText(JSON.stringify(hit.payload ?? {}, null, 2), 'JSON copié.')}><Copy className="h-3 w-3" aria-hidden />JSON</button>
            <button type="button" className="btn" onClick={() => void copyText(curl, 'Commande cURL copiée.')}><Copy className="h-3 w-3" aria-hidden />cURL</button>
          </span>
        </div>
        <p className="break-all font-mono text-[0.65rem]"><span className="font-medium text-info">{hit.method}</span> {hit.url}</p>
        <ul className="mt-1 space-y-0.5 font-mono text-[0.62rem] text-muted-foreground">
          {Object.entries(headers).map(([k, v]: [string, string]) => <li key={k} className="break-all"><span className="text-data">{k}</span>: {v}</li>)}
        </ul>
        <pre className="mt-1.5 overflow-x-auto bg-background p-1.5 font-mono text-[0.62rem]">{curl}</pre>
      </div>
    </div>
  );
}

/** Onglet Data/TMS : flux live, filtres, audit automatique, vues JSON / Tableau / Brut, requête brute. */
export default function InspectorData() {
  const s = useQa(useShallow((st) => ({
    hits: st.hits, hitFilter: st.hitFilter, tracks: st.tracks, search: st.search, oursOnly: st.oursOnly, channelFilter: st.channelFilter,
    sessionFilter: st.sessionFilter, paused: st.capturePaused, skipped: st.skipped, queue: st.queue.length, selectedId: st.selectedHitId, view: st.hitView,
  })));
  const hits = s.hits;

  const { channels, sessions, counts } = useMemo(() => {
    const ch = new Set<string>();
    const se = new Set<string>();
    let data = 0;
    hits.forEach((h: Hit) => { ch.add(h.channel); se.add(h.session); if (h.kind === 'data') data++; });
    return { channels: [...ch], sessions: [...se], counts: { all: hits.length, data, pub: hits.length - data } };
  }, [hits]);

  const filtered = useMemo(() => {
    const q = (s.search ?? '').trim().toLowerCase();
    return hits.filter((h: Hit) =>
      (s.hitFilter === 'all' || h.kind === s.hitFilter) && (s.tracks ?? []).includes(h.track) && (!s.oursOnly || h.ours)
      && (s.channelFilter === 'all' || h.channel === s.channelFilter) && (s.sessionFilter === 'all' || h.session === s.sessionFilter)
      && (!q || `${h.event} ${h.name} ${h.vendor} ${h.url} ${JSON.stringify(h.payload ?? {})}`.toLowerCase().includes(q)));
  }, [hits, s.hitFilter, s.tracks, s.oursOnly, s.channelFilter, s.sessionFilter, s.search]);

  const rows = useMemo(() => filtered.slice(-MAX_ROWS).reverse(), [filtered]);
  const selected = s.selectedId !== null ? hits.find((h: Hit) => h.id === s.selectedId) ?? null : null;
  const nonConform = useMemo(() => filtered.filter((h: Hit) => h.ours && ((h.missing?.length ?? 0) > 0 || h.envWarn)).length, [filtered]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-1.5 border-b border-border p-2">
        <div className="flex items-center gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Rechercher dans les hits</span><Search size={14} className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input className="field h-8 w-full pl-7" placeholder="Événement, clé, valeur…" value={s.search} onChange={e => qa().setSearch(e.target.value)} />
          </label>
          <HitFilters channels={channels} sessions={sessions} counts={counts} />
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button type="button" className="btn" onClick={() => qa().togglePauseCapture()} aria-pressed={s.paused}>
            {s.paused ? <Play className="h-3 w-3" aria-hidden /> : <Pause className="h-3 w-3" aria-hidden />}{s.paused ? 'Reprendre' : 'Pause'}<Kbd k="P" />
          </button>
          <button type="button" className="btn" onClick={() => void copyText(JSON.stringify(rows.slice(0, 50).map((h: Hit) => ({ time: h.time, event: h.event, vendor: h.vendor, url: h.url, status: h.status, missing: h.missing, payload: h.payload })), null, 2), `${Math.min(50, rows.length)} hit(s) copié(s).`)}>
            <Copy className="h-3 w-3" aria-hidden />Copier
          </button>
          <button type="button" className="btn" onClick={() => qa().clearHits()}><Eraser className="h-3 w-3" aria-hidden />Vider<Kbd k="C" /></button>
          <span className="ml-auto flex flex-wrap items-center gap-1">
            {s.paused && <StatusPill tone="warning" icon={Pause} label={`En pause · ${s.skipped} ignoré(s)`} />}
            {s.queue > 0 && <StatusPill tone="warning" icon={Clock} label={`${s.queue} en file`} />}
            {nonConform > 0 ? <StatusPill tone="danger" icon={AlertTriangle} label={`${nonConform} non conforme(s)`} /> : <StatusPill tone="success" icon={CheckCircle2} label="Audit OK" />}
          </span>
        </div>
      </div>

      <div className="min-h-[12rem] flex-1 overflow-y-auto" aria-live="polite" aria-relevant="additions">
        {rows.length ? (
          <ul>{rows.map((h: Hit) => <HitRow key={h.id} hit={h} selected={h.id === s.selectedId} />)}</ul>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 p-6 text-center text-xs text-muted-foreground">
            <Search className="h-5 w-5" aria-hidden />
            {hits.length ? 'Aucun hit ne correspond aux filtres.' : 'Aucun hit capturé : lancez l’app et interagissez dans le miroir.'}
          </div>
        )}
      </div>

      {selected && (
        <div className="max-h-[48%] shrink-0 overflow-y-auto border-t-2 border-info/50 bg-card">
          <HitDetail hit={selected} view={s.view} />
        </div>
      )}
    </div>
  );
}
