'use client';

import Image from 'next/image';
import type { LucideIcon } from 'lucide-react';
import {
  BatteryMedium, CheckCircle2, ChevronLeft, Download, Home, Loader2, Lock, PlayCircle, Radio, Signal, Star, Tv, User, Wifi, WifiOff,
} from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { CONTENTS } from '@/lib/mock-content';
import { getContent } from '@/lib/store-core';
import type { AppScreen, Content, FleetDevice, TestAccount } from '@/lib/qa-types';
import { Player, PlayerInfo } from './mini-player';

const qa = useQa.getState;
export type AppLayout = 'mobile' | 'web' | 'tv';
const NAV: { screen: AppScreen; label: string; icon: LucideIcon }[] = [
  { screen: 'home', label: 'Accueil', icon: Home },
  { screen: 'live', label: 'Direct', icon: Radio },
  { screen: 'downloads', label: 'Téléchargements', icon: Download },
  { screen: 'account', label: 'Mon compte', icon: User },
];

function Logo({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  return (
    <span className={`inline-flex items-center font-medium ${size === 'lg' ? 'text-2xl' : 'text-sm'}`}>
      <span className="bg-primary px-1 text-primary-foreground">TF1</span><span className="pl-0.5 text-tf1red">+</span>
    </span>
  );
}

function Card({ c, focused = false, wide = false }: { c: Content; focused?: boolean; wide?: boolean }) {
  return (
    <button type="button" onClick={() => qa().openContent(c.id)} aria-label={`Ouvrir ${c.title}`}
      className={`group shrink-0 text-left transition-transform ${wide ? 'w-full' : 'w-28'} ${focused ? 'scale-105 outline outline-2 outline-white' : ''}`}>
      <div className="relative aspect-video w-full bg-neutral-800">
        <Image src={c.image} alt={`Vignette ${c.title}`} fill sizes="200px" className="object-cover" />
        {c.premium && <span className="absolute left-1 top-1 inline-flex items-center gap-0.5 bg-black/80 px-1 text-[0.5rem] text-warning"><Star className="h-2.5 w-2.5" aria-hidden />Premium</span>}
        {c.type === 'Direct' && <span className="absolute left-1 top-1 bg-tf1red px-1 text-[0.5rem] font-medium text-white">DIRECT</span>}
      </div>
      <p className="mt-0.5 truncate text-[0.6rem] text-white group-hover:underline">{c.title}</p>
      <p className="truncate text-[0.55rem] text-neutral-400">{c.channel} · {c.type}</p>
    </button>
  );
}

function HomeScreen({ layout }: { layout: AppLayout }) {
  const tvFocus = useQa((s) => s.app.tvFocus);
  if (layout === 'tv') {
    return (
      <div className="p-3">
        <p className="mb-2 text-[0.6rem] uppercase tracking-wider text-neutral-400">Sélection TF1+ · flèches de la télécommande, OK pour lire</p>
        <div className="grid grid-cols-5 gap-2">
          {CONTENTS.map((c: Content, i: number) => <Card key={c.id} c={c} wide focused={i === tvFocus} />)}
        </div>
      </div>
    );
  }
  const hero = CONTENTS[0];
  return (
    <div className="space-y-3 pb-3">
      {hero && (
        <div className="relative aspect-video w-full bg-neutral-800">
          <Image src={hero.image} alt={`Affiche ${hero.title}`} fill sizes="420px" className="object-cover" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black to-transparent p-2">
            <p className="text-xs font-medium text-white">{hero.title}</p>
            <button type="button" onClick={() => qa().openContent(hero.id)} className="mt-1 inline-flex items-center gap-1 bg-white px-2 py-0.5 text-[0.6rem] font-medium text-black"><PlayCircle className="h-3 w-3" aria-hidden />Regarder</button>
          </div>
        </div>
      )}
      {[{ t: 'Reprendre la lecture', items: CONTENTS.slice(1, 6) }, { t: 'Films & séries', items: CONTENTS.slice(4) }].map((rail: { t: string; items: Content[] }) => (
        <div key={rail.t} className="px-2">
          <p className="mb-1 text-[0.65rem] font-medium text-white">{rail.t}</p>
          <div className="scrollbar-none flex gap-2 overflow-x-auto">{rail.items.map((c: Content) => <Card key={c.id} c={c} />)}</div>
        </div>
      ))}
    </div>
  );
}

function LiveScreen() {
  return (
    <div className="space-y-2 p-2">
      <p className="text-[0.65rem] font-medium text-white">Chaînes en direct</p>
      {CONTENTS.filter((c: Content) => c.type === 'Direct').map((c: Content) => <Card key={c.id} c={c} wide />)}
    </div>
  );
}

function DownloadsScreen() {
  const downloads = useQa((s) => s.app.downloads);
  const entries = Object.entries(downloads ?? {});
  const available = CONTENTS.filter((c: Content) => c.dl && downloads?.[c.id] === undefined);
  return (
    <div className="space-y-3 p-2">
      <div>
        <p className="mb-1 text-[0.65rem] font-medium text-white">Mes téléchargements ({entries.length})</p>
        {!entries.length && <p className="text-[0.6rem] text-neutral-400">Aucun téléchargement. Les programmes téléchargés restent lisibles hors ligne.</p>}
        {entries.map(([id, p]: [string, number]) => {
          const c = getContent(id);
          return (
            <div key={id} className="mb-1.5 border border-neutral-800 p-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="truncate text-[0.65rem] text-white">{c?.title ?? id}</span>
                {p >= 100
                  ? <button type="button" onClick={() => qa().playOffline(id)} className="shrink-0 border border-white px-1.5 text-[0.6rem] text-white">Lire hors ligne</button>
                  : <span className="inline-flex items-center gap-1 text-[0.6rem] text-neutral-300"><Loader2 className="h-3 w-3 animate-spin" aria-hidden />{p} %</span>}
              </div>
              <div className="mt-1 h-1 bg-neutral-800"><div className="h-full bg-primary transition-[width]" style={{ width: `${p}%` }} /></div>
              <p className="mt-0.5 text-[0.55rem] text-neutral-400">412 Mo · qualité standard</p>
            </div>
          );
        })}
      </div>
      <div>
        <p className="mb-1 text-[0.65rem] font-medium text-white">Disponibles au téléchargement</p>
        {available.map((c: Content) => (
          <div key={c.id} className="flex items-center justify-between gap-1 border-b border-neutral-800 py-1">
            <span className="truncate text-[0.6rem] text-neutral-200">{c.title}</span>
            <button type="button" aria-label={`Télécharger ${c.title}`} onClick={() => qa().startDownload(c.id)} className="shrink-0 border border-neutral-700 p-0.5 text-white"><Download className="h-3 w-3" aria-hidden /></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AccountScreen({ device }: { device: FleetDevice }) {
  const { accounts, accountId, consent, dlCount } = useQa(useShallow((s) => ({ accounts: s.accounts, accountId: s.accountId, consent: s.consent, dlCount: Object.keys(s.app.downloads ?? {}).length })));
  const acc = (accounts ?? []).find((a: TestAccount) => a.id === accountId);
  return (
    <div className="space-y-2 p-2">
      <div className="border border-neutral-800 p-2">
        <p className="text-[0.55rem] uppercase tracking-wider text-neutral-400">Connecté</p>
        <p className="truncate font-mono text-[0.65rem] text-white">{acc?.email ?? '—'}</p>
        <p className="mt-1 inline-flex items-center gap-1 text-[0.6rem] text-white"><Star className="h-3 w-3 text-warning" aria-hidden />Offre {acc?.offer ?? '—'}</p>
      </div>
      {acc?.offer === 'Free' && <button type="button" onClick={() => qa().openPaywall()} className="w-full bg-white px-2 py-1 text-[0.65rem] font-medium text-black">Passer à Premium — 3,99 €/mois</button>}
      {device.platform !== 'tv' && <button type="button" onClick={() => qa().navigate('tvpair')} className="flex w-full items-center gap-1.5 border border-neutral-700 px-2 py-1 text-[0.65rem] text-white"><Tv className="h-3 w-3" aria-hidden />Connecter un téléviseur</button>}
      <ul className="space-y-1 text-[0.6rem] text-neutral-300">
        <li>Téléchargements : {dlCount}</li>
        <li>Consentement : {consent === 'accept' ? 'tout accepté' : consent === 'refuse' ? 'tout refusé' : 'non renseigné'}</li>
        <li>Version : {device.installedBuild ?? '—'} · {device.os} {device.osVersion}</li>
      </ul>
    </div>
  );
}

function TvPairScreen() {
  const pairing = useQa((s) => s.pairing);
  return (
    <div className="space-y-2 p-3 text-center">
      <button type="button" onClick={() => qa().navigate('account')} className="flex items-center gap-0.5 text-[0.6rem] text-neutral-300"><ChevronLeft className="h-3 w-3" aria-hidden />Mon compte</button>
      <Tv className="mx-auto h-6 w-6 text-white" aria-hidden />
      <p className="text-[0.7rem] font-medium text-white">Connecter un téléviseur</p>
      <p className="text-[0.6rem] text-neutral-300">Saisissez le code affiché sur votre téléviseur.</p>
      <div className="flex justify-center gap-1" aria-label={`Code ${pairing?.code ?? ''}`}>
        {(pairing?.code ?? '').split('').map((ch: string, i: number) => <span key={i} className="flex h-7 w-6 items-center justify-center border border-neutral-600 font-mono text-sm text-white">{ch}</span>)}
      </div>
      <button type="button" disabled={pairing?.status === 'pending'} onClick={() => qa().pairTv()} className="w-full bg-white px-2 py-1 text-[0.65rem] font-medium text-black disabled:opacity-60">Valider</button>
      {pairing?.status === 'pending' && <p className="inline-flex items-center gap-1 text-[0.6rem] text-neutral-300"><Loader2 className="h-3 w-3 animate-spin" aria-hidden />Appairage en cours…</p>}
      {pairing?.status === 'paired' && <p className="inline-flex items-center gap-1 text-[0.6rem] text-success"><CheckCircle2 className="h-3 w-3" aria-hidden />Téléviseur connecté</p>}
    </div>
  );
}

function NavBar({ screen, layout }: { screen: AppScreen; layout: AppLayout }) {
  const items = layout === 'tv' ? NAV.filter((n) => n.screen !== 'downloads') : NAV;
  return (
    <nav aria-label="Navigation de l’app TF1+" className={layout === 'mobile' ? 'grid shrink-0 grid-cols-4 border-t border-neutral-800 bg-neutral-950' : 'flex gap-0.5'}>
      {items.map((n) => {
        const active = screen === n.screen;
        const Icon = n.icon;
        return (
          <button key={n.screen} type="button" aria-current={active ? 'page' : undefined} onClick={() => qa().navigate(n.screen)}
            className={layout === 'mobile'
              ? `flex flex-col items-center gap-0.5 py-1.5 text-[0.5rem] ${active ? 'text-white' : 'text-neutral-400'}`
              : `flex items-center gap-1 px-2 py-1 text-[0.6rem] ${active ? 'bg-white/10 text-white shadow-[inset_0_-2px_0_hsl(var(--primary))]' : 'text-neutral-400 hover:text-white'}`}>
            <Icon className="h-3.5 w-3.5" aria-hidden />{n.label}
          </button>
        );
      })}
    </nav>
  );
}

/** Mini-app TF1+ simulée, rendue dans le cadre du device. */
export default function MiniApp({ device, layout, landscape }: { device: FleetDevice; layout: AppLayout; landscape: boolean }) {
  const v = useQa(useShallow((s) => ({
    launched: s.app.launched, screen: s.app.screen, cmp: s.app.cmpVisible, paywall: s.app.paywall, external: s.app.external,
    advertiser: s.app.ad?.advertiser ?? 'Annonceur', network: s.network, clock: s.clock,
  })));

  if (!v.launched) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 bg-black p-4 text-center">
        <Logo size="lg" />
        {device.installedBuild ? (
          <>
            <p className="text-[0.65rem] text-neutral-300">Build {device.installedBuild} installé · app fermée</p>
            <button type="button" onClick={() => qa().launchApp(false)} className="btn-primary">Lancer l’app</button>
          </>
        ) : (
          <p className="text-[0.65rem] text-neutral-300">Aucun build installé. Glissez un build depuis « Flotte & Builds ».</p>
        )}
      </div>
    );
  }

  const fullPlayer = v.screen === 'player' && (landscape || layout === 'tv');
  const NetIcon = v.network === 'offline' ? WifiOff : v.network === 'wifi' ? Wifi : Signal;

  return (
    <div className="relative flex h-full flex-col bg-black text-white">
      {layout === 'mobile' && !fullPlayer && (
        <div className="flex shrink-0 items-center justify-between px-3 py-1 font-mono text-[0.55rem] text-white">
          <span>{(v.clock ?? '').slice(0, 5)}</span>
          <span className="flex items-center gap-1"><NetIcon className="h-2.5 w-2.5" aria-hidden />{v.network === 'offline' ? 'Hors ligne' : v.network.toUpperCase()}<BatteryMedium className="h-3 w-3" aria-hidden />{device.battery ?? 100}%</span>
        </div>
      )}
      {layout !== 'mobile' && !fullPlayer && (
        <div className="flex shrink-0 items-center gap-3 border-b border-neutral-800 px-3 py-1.5"><Logo /><NavBar screen={v.screen} layout={layout} /></div>
      )}
      {v.network === 'offline' && v.screen !== 'downloads' && !fullPlayer && (
        <p className="flex shrink-0 items-center gap-1 bg-warning/20 px-2 py-0.5 text-[0.55rem] text-warning"><WifiOff className="h-3 w-3" aria-hidden />Hors ligne — seuls les téléchargements sont lisibles</p>
      )}
      {layout === 'mobile' && v.screen === 'home' && <div className="shrink-0 px-2 pb-1"><Logo /></div>}

      <div className={`min-h-0 flex-1 ${fullPlayer ? '' : 'scrollbar-none overflow-y-auto'}`}>
        {v.screen === 'player' ? (
          fullPlayer ? <Player fill /> : (
            <div className={layout === 'web' ? 'grid grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : ''}>
              <Player />
              <PlayerInfo />
            </div>
          )
        ) : v.screen === 'live' ? <LiveScreen />
          : v.screen === 'downloads' ? <DownloadsScreen />
            : v.screen === 'account' ? <AccountScreen device={device} />
              : v.screen === 'tvpair' ? <TvPairScreen />
                : <HomeScreen layout={layout} />}
      </div>

      {layout === 'mobile' && !fullPlayer && <NavBar screen={v.screen} layout="mobile" />}

      {v.paywall === 'sheet' && (
        <div className="absolute inset-x-0 bottom-0 z-20 border-t border-neutral-700 bg-neutral-950 p-3">
          <p className="inline-flex items-center gap-1 text-[0.7rem] font-medium text-white"><Lock className="h-3 w-3" aria-hidden />TF1+ Premium</p>
          <p className="mt-0.5 text-[0.6rem] text-neutral-300">Sans publicité, en avant-première. 3,99 €/mois — sandbox, aucun débit réel.</p>
          <div className="mt-2 flex gap-1.5">
            <button type="button" onClick={() => qa().purchase()} className="flex-1 bg-white px-2 py-1 text-[0.65rem] font-medium text-black">S’abonner</button>
            <button type="button" onClick={() => qa().closePaywall()} className="border border-neutral-600 px-2 py-1 text-[0.65rem] text-white">Plus tard</button>
          </div>
        </div>
      )}

      {v.cmp && (
        <div role="dialog" aria-label="Consentement" className="absolute inset-0 z-30 flex items-end bg-black/70">
          <div className="w-full border-t border-neutral-700 bg-neutral-950 p-3">
            <p className="text-[0.7rem] font-medium text-white">Vos choix de confidentialité</p>
            <p className="mt-0.5 text-[0.6rem] leading-snug text-neutral-300">TF1 et ses partenaires utilisent des traceurs pour mesurer l’audience et personnaliser la publicité (Didomi · TCF v2.2).</p>
            <div className="mt-2 flex gap-1.5">
              <button type="button" onClick={() => qa().cmpChoice('refuse')} className="flex-1 border border-neutral-500 px-2 py-1 text-[0.65rem] text-white">Tout refuser</button>
              <button type="button" onClick={() => qa().cmpChoice('accept')} className="flex-1 bg-white px-2 py-1 text-[0.65rem] font-medium text-black">Tout accepter</button>
            </div>
          </div>
        </div>
      )}

      {v.external && (
        <div className="absolute inset-0 z-40 flex flex-col bg-neutral-100 text-neutral-900">
          <div className="flex items-center gap-1.5 border-b border-neutral-300 bg-white px-2 py-1">
            <button type="button" onClick={() => qa().returnFromExternal()} className="shrink-0 bg-primary px-1.5 py-0.5 text-[0.6rem] font-medium text-primary-foreground">◂ TF1+</button>
            <span className="truncate font-mono text-[0.55rem] text-neutral-700">🔒 {v.advertiser.toLowerCase().replace(/[^a-z]+/g, '-')}.mock/tf1plus?utm_source=tf1plus</span>
          </div>
          <div className="p-3">
            <p className="text-sm font-medium">Site de l’annonceur — {v.advertiser}</p>
            <p className="mt-1 text-[0.65rem] leading-snug text-neutral-700">Le clic pub a ouvert le navigateur (app_background). Revenez via la pilule « ◂ TF1+ » pour vérifier app_foreground et la reprise de la pub.</p>
          </div>
        </div>
      )}
    </div>
  );
}
