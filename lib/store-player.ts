// Store — mini-app TF1+ simulée : navigation, lecteur, pubs (VAST 4.2), téléchargements, paywall, télécommande TV.
import { toast } from 'sonner';
import { hex, randInt, type OurHitSpec } from './hit-factory';
import { ADVERTISERS, CONTENTS } from './mock-content';
import type { AdFormat, AdState, AppScreen, Content, HitValue, TestAccount } from './qa-types';
import { findDevice, getContent, INITIAL_APP, newSession } from './store-core';
import type { GetFn, QaActions, QaState, SetFn } from './store-types';

type PlayerKeys =
  | 'launchApp' | 'navigate' | 'openContent' | 'openRandomContent' | 'togglePlay' | 'seek' | 'tickPlayback' | 'skipAd' | 'adClick'
  | 'returnFromExternal' | 'closePauseAd' | 'cmpChoice' | 'startDownload' | 'tickDownloads' | 'playOffline' | 'openPaywall' | 'purchase'
  | 'closePaywall' | 'tvKey' | 'back' | 'clearCache';

export const AD_DURATION = 15;
export const SCREEN_LABEL: Record<AppScreen, string> = { home: 'Accueil', live: 'Direct', downloads: 'Téléchargements', account: 'Mon compte', player: 'Lecteur', tvpair: 'Connecter un téléviseur' };
export const fmtTime = (sec: number): string => `${String(Math.floor((sec ?? 0) / 60)).padStart(2, '0')}:${String((sec ?? 0) % 60).padStart(2, '0')}`;

export const pubVars = (ad: AdState): Record<string, HitValue> => ({
  ad_format: ad.format, ad_position: ad.position, ad_id: ad.adId, creative_id: ad.creativeId, caid: ad.caid,
  pod_index: ad.index + 1, pod_size: ad.total, ad_duration: ad.duration, advertiser: ad.advertiser,
});

export function makeAd(format: AdFormat, position: string, index: number, total: number, contentId: string | null, offset: number): AdState {
  return {
    format, position, index, total, t: 0, duration: AD_DURATION, adId: `fw_${hex(6)}`, creativeId: `cr_${randInt(50000, 59999)}`,
    caid: `TF1_${(contentId ?? 'live').toUpperCase()}`, skippable: index >= 1, quartiles: [], advertiser: ADVERTISERS[(offset + index) % ADVERTISERS.length] ?? 'Annonceur',
  };
}

export function createPlayerSlice(set: SetFn, get: GetFn): Pick<QaActions, PlayerKeys> {
  const act = (label: string) => get().recordAction(label);
  const emit = (specs: OurHitSpec[], noise: Parameters<QaActions['emit']>[1] = {}) => get().emit(specs, noise);
  const account = (): TestAccount | undefined => get().accounts.find((a: TestAccount) => a.id === get().accountId);
  const hasAds = () => account()?.offer === 'Free';
  const content = (): Content | null => getContent(get().app.contentId);
  const patchApp = (patch: Partial<QaState['app']>) => set((s: QaState) => ({ app: { ...s.app, ...patch } }));

  const startVideo = () => {
    const c = content();
    emit([{ kind: 'data', event: 'video_start', vars: { content_id: c?.id ?? null, program_name: c?.title ?? null, playback_mode: get().app.offlinePlay ? 'offline' : c?.type === 'Direct' ? 'live' : 'online' } }], { noise: ['mediametrie', 'broadpeak'] });
    if (c?.formats.includes('Sponsoring') && hasAds()) {
      patchApp({ sponsoring: 4 });
      emit([{ kind: 'pub', event: 'impression', vars: { ad_format: 'Sponsoring', ad_position: 'billboard', ad_id: 'sp_20c4', creative_id: 'cr_sp_118', caid: `TF1_${c.id.toUpperCase()}` } }]);
    }
  };

  const startPod = (format: AdFormat, position: string, total: number) => {
    const s = get();
    const ad = makeAd(format, position, 0, total, s.app.contentId, s.app.adsServed);
    patchApp({ pod: { format, position, total, index: 0 }, ad, playing: true, pauseAd: false, adsServed: s.app.adsServed + 1, jingles: s.app.jingles + 1 });
    emit([{ kind: 'pub', event: 'ad_request', vars: { ...pubVars(ad), vast_version: '4.2' } }], { noiseFirst: ['wizads'], noise: ['freewheel'] });
    emit([{ kind: 'pub', event: 'impression', vars: pubVars(ad) }, { kind: 'pub', event: 'start', vars: pubVars(ad) }], { noise: ['freewheel'] });
  };

  const advanceAd = (skipped: boolean) => {
    const s = get();
    const ad = s.app.ad;
    const pod = s.app.pod;
    if (!ad || !pod) return;
    if (!skipped) emit([{ kind: 'pub', event: 'complete', vars: pubVars(ad) }], { noise: ['freewheel'] });
    if (ad.index + 1 < pod.total) {
      const next = makeAd(pod.format, pod.position, ad.index + 1, pod.total, s.app.contentId, s.app.adsServed);
      patchApp({ ad: next, pod: { ...pod, index: ad.index + 1 }, adsServed: s.app.adsServed + 1 });
      emit([{ kind: 'pub', event: 'impression', vars: pubVars(next) }, { kind: 'pub', event: 'start', vars: pubVars(next) }], { noise: ['freewheel'] });
      return;
    }
    patchApp({ ad: null, pod: null, jingles: s.app.jingles + 1 });
    emit([{ kind: 'pub', event: 'pod_complete', vars: { ad_format: pod.format, ad_position: pod.position, ad_id: ad.adId, creative_id: ad.creativeId, caid: ad.caid, pod_size: pod.total } }]);
    if (pod.position === 'preroll') startVideo();
    else if (pod.position === 'postroll') {
      patchApp({ playing: false });
      emit([{ kind: 'data', event: 'video_end', vars: { content_id: s.app.contentId } }], { noise: ['mediametrie'] });
    } else emit([{ kind: 'data', event: 'video_resume', vars: { content_id: s.app.contentId, position: s.app.position } }]);
  };

  return {
    launchApp: (cold) => {
      const s = get();
      const d = findDevice(s, s.activeDeviceId);
      if (!d.installedBuild) return void toast.error(`Aucun build installé sur ${d.short}.`);
      set({ session: cold ? newSession() : s.session, app: { ...INITIAL_APP, launched: true, downloads: s.app.downloads, cmpVisible: s.consent === 'deleted' } });
      act(cold ? 'Relancer l’app (cold start)' : 'Lancer l’app');
      emit([{ kind: 'data', event: 'app_launch', vars: { launch_type: cold ? 'cold' : 'warm', page_name: 'splash' } }], { noise: ['firebase', 'datadog'] });
      emit([{ kind: 'data', event: 'display' }], { noise: ['at'] });
    },
    navigate: (screen) => {
      const s = get();
      if (!s.app.launched) return void toast.info('Lancez d’abord l’app.');
      patchApp({ screen, playing: false, ad: null, pod: null, pauseAd: false, external: false, paywall: s.app.paywall === 'sheet' ? null : s.app.paywall, offlinePlay: false });
      act(`Navigation → ${SCREEN_LABEL[screen]}`);
      emit([{ kind: 'data', event: 'display' }], { noise: ['at'] });
    },
    openContent: (id) => {
      const c = getContent(id);
      if (!c) return;
      if (!get().app.launched) get().launchApp(true);
      const s = get();
      const d = findDevice(s, s.activeDeviceId);
      const geoBlocked = !c.geo.includes(s.geo);
      const drmError = (d.id === 'livebox' || d.id === 'witbe1') && !s.drmBypass;
      const needsPaywall = c.premium && account()?.offer === 'Free';
      patchApp({
        screen: 'player', contentId: id, playing: false, position: 0, ad: null, pod: null, pauseAd: false, squeeze: 0, sponsoring: 0, external: false,
        paywall: needsPaywall ? 'sheet' : null, started: false, midrollDone: false, postrollDone: false, geoBlocked, drmError, offlinePlay: false,
      });
      act(`Ouvrir « ${c.title} »`);
      emit([{ kind: 'data', event: 'display', vars: { content_id: id, program_name: c.title, program_type: c.type } }], { noise: ['at'] });
      if (geoBlocked) {
        emit([{ kind: 'data', event: 'geoblock', vars: { error_code: 'GEO_403', content_id: id } }], { noiseFirst: ['playback403'] });
        toast.error(`GEO_403 : « ${c.title} » indisponible depuis ${s.geo}.`);
      } else if (drmError) {
        emit([{ kind: 'data', event: 'player_error', vars: { error_code: 'DRM_4012', key_system: 'com.widevine.alpha', content_id: id } }], { noise: ['datadog'] });
      } else if (needsPaywall) {
        emit([{ kind: 'data', event: 'paywall_display', vars: { paywall_origin: 'player', content_id: id } }]);
      }
    },
    openRandomContent: () => {
      const filter = get().formatFilter;
      const pool = CONTENTS.filter((c: Content) => !filter.length || filter.some((f: AdFormat) => c.formats.includes(f)));
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!pick) return void toast.info('Aucun contenu ne correspond aux formats filtrés.');
      get().openContent(pick.id);
    },
    togglePlay: () => {
      const s = get();
      const app = s.app;
      const c = content();
      if (app.screen !== 'player' || !c || app.geoBlocked || app.drmError || app.paywall === 'sheet' || app.external) return;
      if (!app.started) {
        patchApp({ started: true, playing: true });
        act('Lancer la lecture');
        if (hasAds() && c.formats.includes('Preroll') && !app.offlinePlay) startPod('Preroll', 'preroll', 2);
        else startVideo();
        return;
      }
      if (app.ad) {
        patchApp({ playing: !app.playing });
        act(app.playing ? 'Pause pendant la pub' : 'Reprise de la pub');
        emit([{ kind: 'pub', event: app.playing ? 'pause' : 'resume', vars: pubVars(app.ad) }]);
        return;
      }
      if (app.playing) {
        act('Pause');
        patchApp({ playing: false });
        emit([{ kind: 'data', event: 'video_pause', vars: { content_id: c.id, position: app.position } }]);
        if (hasAds() && c.formats.includes('Pause Ad')) {
          patchApp({ pauseAd: true });
          emit([{ kind: 'pub', event: 'impression', vars: { ad_format: 'Pause Ad', ad_position: 'pause', ad_id: 'pa_7f3c1', creative_id: 'cr_pa_210', caid: `TF1_${c.id.toUpperCase()}` } }], { noise: ['freewheel'] });
        }
      } else {
        act('Reprendre la lecture');
        if (app.pauseAd) emit([{ kind: 'pub', event: 'pause_ad_close', vars: { ad_format: 'Pause Ad', ad_position: 'pause', ad_id: 'pa_7f3c1', creative_id: 'cr_pa_210', caid: `TF1_${c.id.toUpperCase()}` } }]);
        patchApp({ playing: true, pauseAd: false });
        emit([{ kind: 'data', event: 'video_resume', vars: { content_id: c.id, position: app.position } }]);
      }
    },
    seek: (position) => {
      const app = get().app;
      const c = content();
      if (app.screen !== 'player' || !c || app.ad || !app.started) return void toast.info('Lancez la lecture avant d’avancer.');
      const p = Math.max(0, Math.min(c.duration - 10, Math.round(position / 10) * 10));
      patchApp({ position: p });
      act(`Avancer à ${Math.floor(p / 60)}:${String(p % 60).padStart(2, '0')}`);
      emit([{ kind: 'data', event: 'video_seek', vars: { content_id: c.id, position: p } }]);
    },
    tickPlayback: () => {
      const s = get();
      const app = s.app;
      if (app.screen !== 'player' || !app.playing || app.external || app.paywall === 'sheet' || app.geoBlocked || app.drmError) return;
      if (s.network === 'offline' && !app.offlinePlay) return;
      const c = content();
      if (!c) return;
      if (app.ad && app.pod) {
        const ad = app.ad;
        const t = ad.t + 1;
        const marks: [number, string][] = [[Math.ceil(ad.duration * 0.25), 'firstQuartile'], [Math.ceil(ad.duration * 0.5), 'midpoint'], [Math.ceil(ad.duration * 0.75), 'thirdQuartile']];
        const q = marks.find(([m, name]: [number, string]) => t >= m && !ad.quartiles.includes(name));
        patchApp({ ad: { ...ad, t, quartiles: q ? [...ad.quartiles, q[1]] : ad.quartiles } });
        if (q) emit([{ kind: 'pub', event: q[1], vars: pubVars(ad) }], { noise: q[1] === 'midpoint' ? ['freewheel'] : [] });
        if (t >= ad.duration) advanceAd(false);
        return;
      }
      const position = app.position + 10;
      patchApp({ position, sponsoring: Math.max(0, app.sponsoring - 1), squeeze: Math.max(0, app.squeeze - 1) });
      if (position % 60 === 0) {
        emit([{ kind: 'data', event: 'heartbeat', vars: { content_id: c.id, position, playback_mode: app.offlinePlay ? 'offline' : c.type === 'Direct' ? 'live' : 'online' } }], { noise: ['mediametrie'] });
      }
      if (position === 120 && c.formats.includes('Squeeze') && hasAds()) {
        patchApp({ squeeze: 6 });
        emit([{ kind: 'pub', event: 'impression', vars: { ad_format: 'Squeeze', ad_position: 'overlay', ad_id: 'sq_44d0', creative_id: 'cr_7781', caid: `TF1_${c.id.toUpperCase()}` } }]);
      }
      if (position >= 600 && c.formats.includes('Midroll') && !app.midrollDone && hasAds() && !app.offlinePlay) {
        patchApp({ midrollDone: true });
        startPod('Midroll', 'midroll', 3);
        return;
      }
      if (position >= c.duration) {
        if (c.formats.includes('Postroll') && !app.postrollDone && hasAds()) {
          patchApp({ postrollDone: true });
          startPod('Postroll', 'postroll', 1);
        } else {
          patchApp({ playing: false, position: c.duration });
          emit([{ kind: 'data', event: 'video_end', vars: { content_id: c.id } }], { noise: ['mediametrie'] });
        }
      }
    },
    skipAd: () => {
      const ad = get().app.ad;
      if (!ad) return;
      if (!ad.skippable || ad.t < 5) return void toast.info('Skip disponible après 5 s, à partir de la 2e annonce.');
      act('Passer la pub');
      emit([{ kind: 'pub', event: 'skip', vars: pubVars(ad) }]);
      advanceAd(true);
    },
    adClick: () => {
      const ad = get().app.ad;
      if (!ad) return;
      act(`Clic pub « En savoir plus » (${ad.advertiser})`);
      emit([{ kind: 'pub', event: 'click', vars: { ...pubVars(ad), click_url: `https://${ad.advertiser.toLowerCase().replace(/[^a-z]+/g, '-')}.mock/tf1plus` } }], { noise: ['freewheel'] });
      emit([{ kind: 'data', event: 'app_background', vars: { event_source: 'ad_click' } }]);
      patchApp({ external: true, playing: false });
    },
    returnFromExternal: () => {
      if (!get().app.external) return;
      act('Retour app via ◂ TF1+');
      patchApp({ external: false, playing: true });
      emit([{ kind: 'data', event: 'app_foreground', vars: { event_source: 'ad_click_return' } }]);
    },
    closePauseAd: () => {
      const c = content();
      if (!get().app.pauseAd) return;
      act('Fermer la Pause Ad');
      patchApp({ pauseAd: false });
      emit([{ kind: 'pub', event: 'pause_ad_close', vars: { ad_format: 'Pause Ad', ad_position: 'pause', ad_id: 'pa_7f3c1', creative_id: 'cr_pa_210', caid: `TF1_${(c?.id ?? 'x').toUpperCase()}` } }]);
    },
    cmpChoice: (consent) => {
      set((s: QaState) => ({ consent, app: { ...s.app, cmpVisible: false } }));
      act(consent === 'accept' ? 'CMP → Tout accepter' : 'CMP → Tout refuser');
      emit([{ kind: 'data', event: 'consent_update', vars: { cmp_vendor: 'Didomi', cmp_choice: consent } }]);
    },
    startDownload: (id) => {
      const c = getContent(id);
      if (!c) return;
      if (!c.dl) return void toast.error(`« ${c.title} » n’est pas téléchargeable (droits).`);
      if (get().app.downloads[id] !== undefined) return void toast.info('Déjà téléchargé ou en cours.');
      set((s: QaState) => ({ app: { ...s.app, downloads: { ...s.app.downloads, [id]: 0 } } }));
      act(`Télécharger « ${c.title} »`);
      emit([{ kind: 'data', event: 'download_start', vars: { content_id: id } }]);
    },
    tickDownloads: () => {
      const s = get();
      if (s.network === 'offline') return;
      const pending = Object.entries(s.app.downloads).filter(([, p]: [string, number]) => p < 100);
      if (!pending.length) return;
      const downloads = { ...s.app.downloads };
      const done: string[] = [];
      pending.forEach(([id, p]: [string, number]) => {
        downloads[id] = Math.min(100, p + 10);
        if (downloads[id] === 100) done.push(id);
      });
      patchApp({ downloads });
      done.forEach((id: string) => {
        emit([{ kind: 'data', event: 'download_complete', vars: { content_id: id, size_mb: 412 } }]);
        toast.success(`Téléchargement terminé : ${getContent(id)?.title ?? id} (lisible hors ligne).`);
      });
    },
    playOffline: (id) => {
      const c = getContent(id);
      if (!c || (get().app.downloads[id] ?? 0) < 100) return void toast.info('Téléchargement incomplet.');
      patchApp({ screen: 'player', contentId: id, playing: false, position: 0, ad: null, pod: null, pauseAd: false, started: false, midrollDone: false, postrollDone: false, geoBlocked: false, drmError: false, paywall: null, offlinePlay: true, external: false });
      act(`Lire hors ligne « ${c.title} »`);
      emit([{ kind: 'data', event: 'display', vars: { content_id: id, playback_mode: 'offline' } }]);
    },
    openPaywall: () => {
      if (!get().app.launched) get().launchApp(true);
      patchApp({ paywall: 'sheet' });
      act('Ouvrir le paywall (sandbox)');
      emit([{ kind: 'data', event: 'paywall_display', vars: { paywall_origin: get().app.screen } }]);
    },
    purchase: () => {
      const s = get();
      const acc = account();
      const d = findDevice(s, s.activeDeviceId);
      const store = d.os === 'Android' || d.os === 'Android TV' ? 'google_play_test' : 'apple_sandbox';
      act('Achat sandbox « Premium mensuel »');
      emit([{ kind: 'data', event: 'purchase', vars: { product_id: 'tf1plus_premium_monthly', price: 3.99, currency: 'EUR', store } }], { noise: ['firebase'] });
      set((st: QaState) => ({ accounts: st.accounts.map((a: TestAccount) => (a.id === acc?.id ? { ...a, offer: 'Premium' } : a)), app: { ...st.app, paywall: 'done' } }));
      toast.success(`Achat sandbox validé (${store}) — aucun débit réel.`);
    },
    closePaywall: () => {
      const s = get();
      const c = content();
      const blocked = s.app.paywall === 'sheet' && c?.premium && account()?.offer === 'Free' && s.app.screen === 'player';
      patchApp({ paywall: null, ...(blocked ? { screen: 'home' as AppScreen, contentId: null } : {}) });
    },
    tvKey: (k) => {
      const s = get();
      const app = s.app;
      if (!app.launched) return void get().launchApp(true);
      const n = CONTENTS.length;
      if (app.screen === 'player') {
        if (k === 'ok' || k === 'play') get().togglePlay();
        else if (k === 'back' || k === 'home') get().back();
        else if (k === 'right' && app.started && !app.ad) get().seek(app.position + 60);
        else if (k === 'left' && app.started && !app.ad) get().seek(app.position - 60);
        return;
      }
      const moves: Record<string, number> = { up: -5, down: 5, left: -1, right: 1 };
      if (moves[k] !== undefined) return patchApp({ tvFocus: (app.tvFocus + (moves[k] ?? 0) + n) % n });
      if (k === 'ok') {
        const c = CONTENTS[app.tvFocus];
        if (c) get().openContent(c.id);
      } else if (k === 'home' || k === 'back') get().navigate('home');
    },
    back: () => {
      const app = get().app;
      if (app.external) return get().returnFromExternal();
      if (app.paywall) return get().closePaywall();
      if (app.pauseAd) return get().closePauseAd();
      if (app.launched && app.screen !== 'home') get().navigate('home');
    },
    clearCache: () => {
      set((s: QaState) => ({ app: { ...INITIAL_APP, launched: false, downloads: {} }, session: s.session }));
      act('Vider le cache');
      toast.success('Cache vidé : téléchargements supprimés, prochain lancement à froid.');
    },
  };
}
