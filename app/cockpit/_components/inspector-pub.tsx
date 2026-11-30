'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, CircleDashed, Copy, Fingerprint, ListChecks, Megaphone, MousePointerClick, Music2, PauseCircle, ShieldCheck, SkipForward,
  Timer, Tv, XCircle,
} from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { AD_BREAKS } from '@/lib/mock-content';
import type { AdBreak, Hit, HitValue } from '@/lib/qa-types';
import { StatusPill } from '@/components/qa/status';
import { Bar, SectionTitle, Segmented, copyText } from './ui';

const qa = useQa.getState;
const VAST_SEQ = ['ad_request', 'impression', 'start', 'firstQuartile', 'midpoint', 'thirdQuartile', 'complete', 'pod_complete'];
const QUARTILES: [string, string][] = [['firstQuartile', '25 %'], ['midpoint', '50 %'], ['thirdQuartile', '75 %']];
const CORRELATION: { vendor: string; label: string; keys: string[] }[] = [
  { vendor: 'Wizads', label: 'Wizads · décision', keys: ['decision_id', 'segments'] },
  { vendor: 'FreeWheel VAST', label: 'FreeWheel · VAST', keys: ['caid', 'nw', 'prof'] },
  { vendor: 'Datadog RUM', label: 'Datadog RUM', keys: ['correlationId'] },
  { vendor: 'Broadpeak CDN', label: 'Broadpeak · SSAI', keys: ['bpkio_sessionid', 'ssai'] },
];
const CHANNELS = ['all', ...Array.from(new Set(AD_BREAKS.map((b: AdBreak) => b.channel)))];

function Counter({ icon: Icon, label, value, tone }: { icon: typeof Megaphone; label: string; value: number; tone: string }) {
  return (
    <div className="border border-border bg-background p-1.5">
      <p className="flex items-center gap-1 text-[0.6rem] uppercase tracking-wide text-muted-foreground"><Icon className={`h-3 w-3 ${tone}`} aria-hidden />{label}</p>
      <p className="font-mono text-base font-medium leading-tight">{value}</p>
    </div>
  );
}

/** Onglet Pub : annonce en cours, séquence VAST du dernier pod, identifiants de corrélation tiers, coupures TV (Cover+ / ICB). */
export default function InspectorPub() {
  const s = useQa(useShallow((st) => ({
    hits: st.hits, ad: st.app.ad, pod: st.app.pod, pauseAd: st.app.pauseAd, adsServed: st.app.adsServed, jingles: st.app.jingles, consent: st.consent,
  })));
  const [channel, setChannel] = useState<string>('all');
  const hits = s.hits ?? [];

  const stats = useMemo(() => {
    const pub = hits.filter((h: Hit) => h.kind === 'pub');
    const ours = pub.filter((h: Hit) => h.ours && h.source === 'cockpit');
    let start = -1;
    for (let i = ours.length - 1; i >= 0; i--) {
      if (ours[i]?.event === 'ad_request') { start = i; break; }
    }
    const format = start >= 0 ? ours[start]?.payload?.ad_format : null;
    const podHits = start >= 0 ? ours.slice(start).filter((h: Hit) => h.payload?.ad_format === format) : [];
    const seq = VAST_SEQ.map((ev: string) => ({ ev, count: podHits.filter((h: Hit) => h.event === ev).length }));
    const byFormat = new Map<string, number>();
    ours.filter((h: Hit) => h.event === 'impression').forEach((h: Hit) => {
      const f = String(h.payload?.ad_format ?? '—');
      byFormat.set(f, (byFormat.get(f) ?? 0) + 1);
    });
    const corr = CORRELATION.map((c) => {
      let last: Hit | null = null;
      for (let i = hits.length - 1; i >= 0; i--) {
        if (hits[i]?.vendor === c.vendor) { last = hits[i] ?? null; break; }
      }
      return { ...c, hit: last };
    });
    return {
      total: pub.length,
      nonConform: ours.filter((h: Hit) => (h.missing?.length ?? 0) > 0 || h.envWarn).length,
      tcfMissing: ours.filter((h: Hit) => (h.missing ?? []).includes('consent_tcf')).length,
      oursCount: ours.length,
      format: format ? String(format) : null,
      seq,
      byFormat: [...byFormat.entries()],
      corr,
    };
  }, [hits]);

  const breaks = useMemo(() => AD_BREAKS.filter((b: AdBreak) => channel === 'all' || b.channel === channel), [channel]);
  const ad = s.ad;
  const seqDone = stats.seq.filter((x) => x.count > 0).length;

  return (
    <div className="space-y-4 p-3">
      <section>
        <SectionTitle icon={Megaphone} right={<StatusPill tone="muted" icon={ShieldCheck} label={`CMP : ${s.consent === 'accept' ? 'accepté' : s.consent === 'refuse' ? 'refusé' : 'supprimé'}`} />}>Annonce en cours</SectionTitle>
        {ad ? (
          <div className="space-y-1.5 border border-pub/40 bg-pub/5 p-2" aria-live="polite">
            <div className="flex flex-wrap items-center gap-1">
              <StatusPill tone="pub" icon={Megaphone} label={`${ad.format} · ${ad.position}`} />
              <span className="text-[0.68rem]">Annonce {ad.index + 1}/{ad.total}</span>
              <span className="ml-auto flex items-center gap-1 font-mono text-[0.68rem]"><Timer className="h-3 w-3" aria-hidden />{Math.max(0, ad.duration - ad.t)} s</span>
            </div>
            <p className="text-xs font-medium">{ad.advertiser}</p>
            <Bar value={(ad.t / Math.max(1, ad.duration)) * 100} tone="pub" />
            <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 font-mono text-[0.65rem]">
              <dt className="text-muted-foreground">ad_id</dt><dd className="truncate">{ad.adId}</dd>
              <dt className="text-muted-foreground">creative_id</dt><dd className="truncate">{ad.creativeId}</dd>
              <dt className="text-muted-foreground">caid</dt><dd className="truncate">{ad.caid}</dd>
            </dl>
            <div className="flex flex-wrap gap-1">
              {QUARTILES.map(([q, label]: [string, string]) => (ad.quartiles ?? []).includes(q)
                ? <StatusPill key={q} tone="success" icon={CheckCircle2} label={`${q} (${label})`} />
                : <StatusPill key={q} tone="muted" icon={CircleDashed} label={`${q} (${label})`} />)}
            </div>
            <div className="flex flex-wrap gap-1 pt-0.5">
              <button type="button" className="btn" disabled={!ad.skippable || ad.t < 5} onClick={() => qa().skipAd()} title={ad.skippable ? 'Passer après 5 s' : 'Annonce non passable'}>
                <SkipForward className="h-3 w-3" aria-hidden />{ad.skippable ? (ad.t < 5 ? `Passer dans ${5 - ad.t} s` : 'Passer l’annonce') : 'Non passable'}
              </button>
              <button type="button" className="btn" onClick={() => qa().adClick()}><MousePointerClick className="h-3 w-3" aria-hidden />En savoir plus</button>
            </div>
          </div>
        ) : s.pauseAd ? (
          <div className="flex items-center gap-2 border border-pub/40 bg-pub/5 p-2 text-xs">
            <PauseCircle className="h-4 w-4 text-pub" aria-hidden />Pause Ad affichée — vérifier l’impression unique.
            <button type="button" className="btn ml-auto" onClick={() => qa().closePauseAd()}>Fermer</button>
          </div>
        ) : (
          <p className="border border-dashed border-border p-3 text-center text-[0.7rem] text-muted-foreground">Aucune annonce en cours. Lancez un contenu avec pub (compte Free) dans le miroir.</p>
        )}
        <div className="mt-2 grid grid-cols-4 gap-1">
          <Counter icon={Megaphone} label="Annonces" value={s.adsServed ?? 0} tone="text-pub" />
          <Counter icon={Music2} label="Jingles" value={s.jingles ?? 0} tone="text-info" />
          <Counter icon={ListChecks} label="Hits pub" value={stats.total} tone="text-data" />
          <Counter icon={AlertTriangle} label="Non conf." value={stats.nonConform} tone="text-danger" />
        </div>
        {stats.byFormat.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {stats.byFormat.map(([f, n]: [string, number]) => <span key={f} className="border border-border px-1.5 py-0.5 font-mono text-[0.62rem]">{f} × {n}</span>)}
          </div>
        )}
      </section>

      <section>
        <SectionTitle icon={ListChecks} right={<span className="text-[0.62rem] text-muted-foreground">{stats.format ? `Dernier pod : ${stats.format}` : 'Aucun pod'}</span>}>Séquence VAST 4.2</SectionTitle>
        <Bar value={(seqDone / VAST_SEQ.length) * 100} tone={seqDone === VAST_SEQ.length ? 'success' : 'pub'} className="mb-1.5" />
        <ol className="grid grid-cols-2 gap-x-2 gap-y-0.5">
          {stats.seq.map((x, i: number) => (
            <li key={x.ev} className="flex items-center gap-1 font-mono text-[0.68rem]">
              <span className="w-3 text-right text-muted-foreground">{i + 1}</span>
              {x.count > 0 ? <CheckCircle2 className="h-3 w-3 text-success" aria-label="vu" /> : <XCircle className="h-3 w-3 text-muted-foreground" aria-label="non vu" />}
              <span className={x.count > 0 ? '' : 'text-muted-foreground'}>{x.ev}</span>
              {x.count > 0 && <span className="ml-auto text-muted-foreground">×{x.count}</span>}
            </li>
          ))}
        </ol>
        <div className="mt-1.5">
          {stats.oursCount === 0 ? (
            <StatusPill tone="muted" icon={CircleDashed} label="consent_tcf : aucun hit pub à auditer" />
          ) : stats.tcfMissing > 0 ? (
            <StatusPill tone="danger" icon={AlertTriangle} label={`consent_tcf absent sur ${stats.tcfMissing} hit(s)`} />
          ) : (
            <StatusPill tone="success" icon={CheckCircle2} label="consent_tcf présent sur tous nos hits pub" />
          )}
        </div>
      </section>

      <section>
        <SectionTitle icon={Fingerprint}>Identifiants de corrélation</SectionTitle>
        <ul className="space-y-1">
          {stats.corr.map((c) => (
            <li key={c.vendor} className="border border-border bg-background p-1.5">
              <p className="flex items-center gap-1 text-[0.68rem] font-medium">
                {c.label}
                {c.hit ? <span className="ml-auto font-mono text-[0.6rem] text-muted-foreground">{c.hit.time}</span> : <span className="ml-auto text-[0.6rem] text-muted-foreground">non observé</span>}
              </p>
              {c.hit && c.keys.map((k: string) => {
                const v: HitValue | undefined = c.hit?.payload?.[k];
                const txt = v === null || v === undefined ? '—' : String(v);
                return (
                  <div key={k} className="flex items-center gap-1 font-mono text-[0.65rem]">
                    <span className="text-data">{k}</span>
                    <span className="min-w-0 flex-1 truncate">{txt}</span>
                    <button type="button" className="btn-icon h-5 w-5" onClick={() => void copyText(txt, `${k} copié.`)} aria-label={`Copier ${k}`}><Copy className="h-3 w-3" aria-hidden /></button>
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionTitle icon={Tv}>Coupures TV & Cover+ / ICB</SectionTitle>
        <Segmented<string> label="Filtrer les coupures par chaîne" value={channel} onChange={setChannel} className="mb-1.5"
          options={CHANNELS.map((c: string) => ({ value: c, label: c === 'all' ? 'Toutes' : c }))} />
        <ul className="space-y-0.5">
          {breaks.map((b: AdBreak) => (
            <li key={`${b.channel}-${b.time}`} className="grid grid-cols-[3rem_2.6rem_minmax(0,1fr)_auto] items-center gap-1.5 border-b border-border py-1 text-[0.68rem]">
              <span className="font-medium">{b.channel}</span>
              <span className="font-mono">{b.time}</span>
              <span className="min-w-0 truncate text-muted-foreground">{b.kind} · {b.duration} · {b.spots} spots</span>
              {b.kind.includes('Cover+') ? <StatusPill tone="pub" icon={Megaphone} label="Cover+ / ICB" /> : <StatusPill tone="muted" icon={Tv} label="Linéaire" />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
