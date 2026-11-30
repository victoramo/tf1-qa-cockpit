'use client';

import Image from 'next/image';
import type { MouseEvent, ReactNode } from 'react';
import { Download, FastForward, Lock, Pause, Play, Rewind, ShieldAlert, SkipForward, Star, Timer, WifiOff, X } from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { getContent } from '@/lib/store-core';
import { fmtTime } from '@/lib/store-player';
import type { AdFormat } from '@/lib/qa-types';

const qa = useQa.getState;
const QUARTILES: [string, number][] = [['firstQuartile', 25], ['midpoint', 50], ['thirdQuartile', 75]];

function Overlay({ icon: Icon, title, text, children }: { icon: typeof Lock; title: string; text: string; children?: ReactNode }) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-black/85 p-3 text-center">
      <Icon className="h-6 w-6 text-white" aria-hidden />
      <p className="font-mono text-[0.7rem] font-medium text-white">{title}</p>
      <p className="text-[0.65rem] leading-snug text-neutral-300">{text}</p>
      {children}
    </div>
  );
}

/** Lecteur TF1+ simulé : pubs VAST (pod, quartiles, skip), Pause Ad, Squeeze, Sponsoring, GEO_403, DRM, paywall. */
export function Player({ fill = false }: { fill?: boolean }) {
  const app = useQa((s) => s.app);
  const { network, geo } = useQa(useShallow((s) => ({ network: s.network, geo: s.geo })));
  const c = getContent(app?.contentId ?? null);
  if (!c || !app) return null;

  const ad = app.ad;
  const offlineBlock = network === 'offline' && !app.offlinePlay;
  const locked = app.paywall === 'sheet' && c.premium;
  const blocked = app.geoBlocked || app.drmError || locked || offlineBlock;
  const squeeze = (app.squeeze ?? 0) > 0 && !ad;
  const pct = c.duration ? Math.min(100, (app.position / c.duration) * 100) : 0;
  const hasMidroll = (c.formats ?? []).includes('Midroll' as AdFormat);

  const onSeek = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const ratio = r.width ? (e.clientX - r.left) / r.width : 0;
    qa().seek(Math.max(0, ratio) * c.duration);
  };

  return (
    <div className={`relative w-full overflow-hidden bg-black ${fill ? 'h-full' : 'aspect-video'}`}>
      <div className={`absolute inset-0 origin-top-left transition-transform duration-500 ${squeeze ? 'scale-[0.7]' : ''}`}>
        <Image src={c.image} alt={`Image du programme ${c.title}`} fill sizes="640px" className={`object-cover transition-opacity ${app.playing && !ad ? 'opacity-100' : 'opacity-55'}`} />
        {!blocked && !ad && !app.pauseAd && (
          <button type="button" aria-label={app.playing ? 'Mettre en pause' : 'Lancer la lecture'} onClick={() => qa().togglePlay()} className="absolute inset-0 flex items-center justify-center">
            {!app.playing && <span className="flex h-11 w-11 items-center justify-center border border-white/70 bg-black/60"><Play className="h-5 w-5 text-white" aria-hidden /></span>}
          </button>
        )}
      </div>

      <span className="pointer-events-none absolute left-1.5 top-1.5 z-[5] bg-black/70 px-1.5 py-0.5 font-mono text-[0.6rem] text-white">
        {app.offlinePlay ? 'HORS LIGNE · ' : c.type === 'Direct' ? '● DIRECT · ' : ''}{c.title} · {fmtTime(app.position)}
      </span>

      {(app.sponsoring ?? 0) > 0 && !ad && (
        <span className="absolute right-1.5 top-1.5 z-[5] border border-pub/60 bg-black/80 px-1.5 py-0.5 text-[0.6rem] text-white">Sponsoring · Présenté par Maison Lumière</span>
      )}

      {squeeze && (
        <div className="pointer-events-none absolute inset-0 z-[4]">
          <div className="absolute bottom-0 right-0 top-0 flex w-[30%] flex-col items-center justify-center gap-1 bg-gradient-to-b from-pub/90 to-black p-1 text-center">
            <span className="text-[0.55rem] uppercase tracking-wider text-white/80">Squeeze · {app.squeeze}</span>
            <span className="text-[0.7rem] font-medium text-white">Voltéa e-SUV</span>
            <span className="text-[0.55rem] text-white/80">Essai gratuit</span>
          </div>
          <div className="absolute bottom-0 left-0 h-[30%] w-[70%] bg-gradient-to-r from-black to-pub/80 p-1.5 text-[0.6rem] text-white">Électrique, 0 € d’entretien pendant 3 ans*</div>
        </div>
      )}

      {app.geoBlocked ? (
        <Overlay icon={Lock} title="GEO_403" text={`Ce programme n’est pas disponible dans votre zone géographique (${geo}).`} />
      ) : app.drmError ? (
        <Overlay icon={ShieldAlert} title="DRM_4012 · com.widevine.alpha" text="Erreur de licence Widevine L1. Activez « Bypass DRM » puis réessayez.">
          <button type="button" onClick={() => qa().openContent(c.id)} className="mt-1 border border-white/60 px-2 py-0.5 text-[0.65rem] text-white hover:bg-white/10">Réessayer</button>
        </Overlay>
      ) : locked ? (
        <Overlay icon={Star} title="Contenu TF1+ Premium" text="Abonnez-vous pour regarder sans publicité." />
      ) : offlineBlock ? (
        <Overlay icon={WifiOff} title="Pas de connexion internet" text="Les hits sont mis en file d’attente (statut queued)." />
      ) : ad ? (
        <div className="absolute inset-0 z-10 flex flex-col justify-between bg-gradient-to-br from-pub/80 via-black/90 to-black p-2">
          <div className="flex items-center justify-between gap-1">
            <span className="border border-warning/70 bg-black/70 px-1.5 py-0.5 text-[0.6rem] font-medium text-warning">PUBLICITÉ · {ad.format} · Annonce {ad.index + 1}/{ad.total}</span>
            <span className="flex items-center gap-1 font-mono text-[0.65rem] text-white"><Timer className="h-3 w-3" aria-hidden />{Math.max(0, ad.duration - ad.t)} s</span>
          </div>
          <div className="text-center">
            <p className="text-sm font-medium text-white">{ad.advertiser}</p>
            <p className="font-mono text-[0.6rem] text-neutral-300">{ad.creativeId} · {ad.caid}</p>
            {!app.playing && <p className="mt-1 text-[0.6rem] text-warning">Pub en pause</p>}
          </div>
          <div className="flex items-center justify-between gap-1">
            <button type="button" onClick={() => qa().adClick()} className="border border-white bg-white px-2 py-0.5 text-[0.65rem] font-medium text-black hover:bg-neutral-200">En savoir plus ↗</button>
            {ad.skippable ? (
              <button type="button" onClick={() => qa().skipAd()} disabled={ad.t < 5} className="inline-flex items-center gap-1 border border-white/70 bg-black/60 px-2 py-0.5 text-[0.65rem] text-white disabled:opacity-60">
                {ad.t < 5 ? `Passer dans ${5 - ad.t} s` : 'Passer'} <SkipForward className="h-3 w-3" aria-hidden />
              </button>
            ) : <span className="text-[0.6rem] text-neutral-300">Non désactivable</span>}
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div className="h-full bg-warning transition-[width]" style={{ width: `${(ad.t / Math.max(1, ad.duration)) * 100}%` }} />
            {QUARTILES.map(([q, at]: [string, number]) => (
              <span key={q} title={q} className={`absolute top-[-2px] h-2 w-0.5 ${ad.quartiles.includes(q) ? 'bg-white' : 'bg-white/40'}`} style={{ left: `${at}%` }} />
            ))}
          </div>
        </div>
      ) : app.pauseAd ? (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-1.5 bg-black/70 p-2 text-center">
          <button type="button" aria-label="Fermer la Pause Ad" onClick={() => qa().closePauseAd()} className="absolute right-1.5 top-1.5 border border-white/60 p-0.5 text-white hover:bg-white/10"><X className="h-3 w-3" aria-hidden /></button>
          <span className="border border-pub/70 bg-pub/30 px-1.5 py-0.5 text-[0.6rem] font-medium text-white">PAUSE AD</span>
          <p className="text-xs font-medium text-white">Banque Azur — format Pause</p>
          <button type="button" onClick={() => qa().togglePlay()} className="inline-flex items-center gap-1 border border-white/70 px-2 py-0.5 text-[0.65rem] text-white hover:bg-white/10"><Play className="h-3 w-3" aria-hidden />Reprendre</button>
        </div>
      ) : null}

      {!ad && !blocked && (
        <button type="button" aria-label="Barre de progression : cliquer pour avancer" onClick={onSeek} className="absolute bottom-0 left-0 right-0 z-[6] h-2.5">
          <span className="absolute bottom-0 left-0 right-0 h-1 bg-white/25" />
          <span className="absolute bottom-0 left-0 h-1 bg-primary" style={{ width: `${pct}%` }} />
          {hasMidroll && <span title="Midroll à 10:00" className="absolute bottom-0 h-2 w-1 bg-warning" style={{ left: `${(600 / Math.max(1, c.duration)) * 100}%` }} />}
        </button>
      )}
    </div>
  );
}

/** Infos et contrôles sous le lecteur (portrait mobile, web). */
export function PlayerInfo() {
  const { contentId, position, playing, started, hasAd, dl } = useQa(useShallow((s) => ({
    contentId: s.app.contentId, position: s.app.position, playing: s.app.playing, started: s.app.started, hasAd: !!s.app.ad,
    dl: s.app.contentId ? s.app.downloads?.[s.app.contentId] : undefined,
  })));
  const c = getContent(contentId);
  if (!c) return null;
  const canSeek = started && !hasAd;
  return (
    <div className="space-y-2 p-2.5">
      <div>
        <p className="text-[0.6rem] uppercase tracking-wider text-neutral-400">{c.channel} · {c.type}</p>
        <h4 className="text-sm font-medium text-white">{c.title}</h4>
        <p className="text-[0.65rem] leading-snug text-neutral-300">{c.synopsis}</p>
      </div>
      <div className="flex items-center justify-between font-mono text-[0.65rem] text-neutral-300">
        <span>{fmtTime(position)}</span><span>{fmtTime(c.duration)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <button type="button" aria-label="Reculer d’une minute" disabled={!canSeek} onClick={() => qa().seek(position - 60)} className="border border-neutral-700 p-1 text-white disabled:opacity-40"><Rewind className="h-3.5 w-3.5" aria-hidden /></button>
        <button type="button" aria-label={playing ? 'Pause' : 'Lecture'} onClick={() => qa().togglePlay()} className="border border-white bg-white p-1 text-black">{playing ? <Pause className="h-3.5 w-3.5" aria-hidden /> : <Play className="h-3.5 w-3.5" aria-hidden />}</button>
        <button type="button" aria-label="Avancer d’une minute" disabled={!canSeek} onClick={() => qa().seek(position + 60)} className="border border-neutral-700 p-1 text-white disabled:opacity-40"><FastForward className="h-3.5 w-3.5" aria-hidden /></button>
        {c.formats.includes('Midroll') && <button type="button" disabled={!canSeek} onClick={() => qa().seek(590)} className="border border-neutral-700 px-1.5 py-1 text-[0.6rem] text-white disabled:opacity-40">Aller à 09:50</button>}
        {c.dl && (
          <button type="button" onClick={() => qa().startDownload(c.id)} className="ml-auto inline-flex items-center gap-1 border border-neutral-700 px-1.5 py-1 text-[0.6rem] text-white">
            <Download className="h-3 w-3" aria-hidden />{dl === undefined ? 'Télécharger' : dl >= 100 ? 'Téléchargé' : `${dl} %`}
          </button>
        )}
      </div>
      {c.formats.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {c.formats.map((f: AdFormat) => <span key={f} className="border border-neutral-700 px-1 text-[0.55rem] text-neutral-300">{f}</span>)}
        </div>
      )}
    </div>
  );
}
