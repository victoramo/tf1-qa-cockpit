// Store — helpers partagés, données initiales, actions UI / contexte / hits.
import { toast } from 'sonner';
import { compatible } from './install-targets';
import { buildOurHit, buildVendorHit, rand, type HitContext, type OurHitSpec, type VendorKey } from './hit-factory';
import { CONTENTS, INITIAL_ACCOUNTS, INITIAL_ANOMALIES, INITIAL_TESTS } from './mock-content';
import { BUILDS, ECOSYSTEM, EXPECTED_VERSION, FLEET, INITIAL_CAPTURES } from './mock-fleet';
import type { Content, FleetDevice, Hit, HitTrack, MiniAppState, Network } from './qa-types';
import type { EmitOptions, GetFn, QaActions, QaData, QaState, SetFn } from './store-types';

export const MAX_HITS = 600;
export const ALL_TRACKS: HitTrack[] = ['App', 'TagCo', 'Pub', 'Mesure', 'Réseau', 'Tiers'];
export const NETWORK_CYCLE: Network[] = ['wifi', '4g', '3g', 'offline'];
export const NETWORK_LABEL: Record<Network, string> = { wifi: 'Wi-Fi', '4g': '4G', '3g': '3G', offline: 'Hors ligne' };

export function nowTime(): string {
  return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Europe/Paris' });
}
export function nowStamp(): string {
  const d = new Date();
  const date = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', timeZone: 'Europe/Paris' });
  const t = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  return `${date} ${t}`;
}

export const findDevice = (s: QaData, id: string): FleetDevice => s.fleet.find((d: FleetDevice) => d.id === id) ?? s.fleet[0];
export const getContent = (id: string | null): Content | null => CONTENTS.find((c: Content) => c.id === id) ?? null;
export const newSession = (): string => `S-${Math.floor(rand() * 0xffffff).toString(16).toUpperCase().padStart(6, '0')}`;

export function pageNameFor(app: MiniAppState): string {
  if (!app.launched) return 'splash';
  const map: Record<string, string> = { player: 'player', live: 'live', downloads: 'downloads', account: 'mon_compte', tvpair: 'tv_pairing', home: 'home' };
  return map[app.screen] ?? 'home';
}

export function ctxFor(s: QaData, device: FleetDevice, suffix: string): HitContext {
  const content = getContent(s.app.contentId);
  const inPlayer = s.app.screen === 'player' && !!content;
  return {
    env: s.env,
    device,
    version: device.installedBuild ?? EXPECTED_VERSION,
    account: s.accounts.find((a) => a.id === s.accountId) ?? null,
    network: s.network,
    geo: s.geo,
    consent: s.consent,
    orientation: s.orientation,
    session: `${s.session}${suffix}`,
    channel: inPlayer && content ? content.channel : 'TF1+',
    pageName: pageNameFor(s.app),
    contentId: inPlayer ? s.app.contentId : null,
  };
}

// Bugs simulés, cohérents avec les anomalies ouvertes (TFP-4835, TFP-4830, TFP-4821) + une régression TV.
function bugDrops(d: FleetDevice, spec: OurHitSpec): string[] {
  if (spec.kind === 'pub' && spec.event === 'midpoint' && d.os === 'Android') return ['creative_id'];
  if (spec.kind === 'data' && spec.event === 'heartbeat' && spec.vars?.playback_mode === 'offline' && d.os === 'Android') return ['tVersion'];
  if (spec.kind === 'data' && spec.event === 'display' && (d.os === 'Tizen' || d.os === 'webOS')) return ['ext_syndication'];
  return [];
}
const isDuplicated = (d: FleetDevice, spec: OurHitSpec): boolean =>
  spec.kind === 'pub' && spec.event === 'impression' && spec.vars?.ad_format === 'Pause Ad' && (d.os === 'iOS' || d.os === 'iPadOS');

export function targetsOf(s: QaData): FleetDevice[] {
  const main = findDevice(s, s.activeDeviceId);
  if (s.mode !== 'jumeaux') return [main];
  return [main, findDevice(s, s.twinDeviceId)];
}

export function emitHits(set: SetFn, get: GetFn, specs: OurHitSpec[], opts: EmitOptions = {}, source: Hit['source'] = 'cockpit'): void {
  const s = get();
  const filterNoise = (list: VendorKey[] | undefined) => (list ?? []).filter((v: VendorKey) => !(s.consent !== 'accept' && v === 'firebase'));
  const noiseFirst = filterNoise(opts.noiseFirst);
  const noise = filterNoise(opts.noise);
  const targets = targetsOf(s);
  if (s.capturePaused) {
    set({ skipped: s.skipped + (specs.length + noise.length + noiseFirst.length) * targets.length });
    return;
  }
  const offline = s.network === 'offline';
  const time = nowTime();
  const label = specs[0]?.event ?? 'event';
  let seq = s.seq;
  const out: Hit[] = [];
  targets.forEach((device: FleetDevice, i: number) => {
    const ctx = ctxFor(s, device, i === 1 ? '-B' : '');
    const meta = () => ({ id: ++seq, time, actionId: s.currentActionId, source });
    noiseFirst.forEach((v: VendorKey) => out.push(buildVendorHit(v, ctx, label, meta(), offline)));
    specs.forEach((spec: OurHitSpec) => {
      const full: OurHitSpec = { ...spec, drop: [...(spec.drop ?? []), ...bugDrops(device, spec)] };
      const n = isDuplicated(device, spec) ? 2 : 1;
      for (let k = 0; k < n; k++) out.push(buildOurHit(ctx, full, meta(), offline ? 'queued' : 200));
    });
    noise.forEach((v: VendorKey) => out.push(buildVendorHit(v, ctx, label, meta(), offline)));
  });
  const queued = out.filter((h: Hit) => h.status === 'queued').map((h: Hit) => h.id);
  set({ seq, hits: [...s.hits, ...out].slice(-MAX_HITS), queue: queued.length ? [...s.queue, ...queued] : s.queue });
}

export const INITIAL_APP: MiniAppState = {
  launched: true, screen: 'home', contentId: null, playing: false, position: 0, ad: null, pod: null, pauseAd: false, squeeze: 0,
  sponsoring: 0, external: false, paywall: null, downloads: { c4: 100 }, loggedIn: true, cmpVisible: false, offlinePlay: false,
  tvFocus: 0, postrollDone: false, started: false, midrollDone: false, geoBlocked: false, drmError: false, adsServed: 0, jingles: 0,
};

function seedHits(base: QaData): { hits: Hit[]; seq: number } {
  const device = findDevice(base, 'ip15');
  const hits: Hit[] = [];
  let seq = 0;
  const push = (time: string, actionId: number, build: (ctx: HitContext, id: number) => Hit, page: string, contentId: string | null) => {
    const ctx: HitContext = { ...ctxFor(base, device, ''), pageName: page, contentId, channel: contentId ? 'TF1' : 'TF1+' };
    hits.push(build(ctx, ++seq + 2));
  };
  const our = (spec: OurHitSpec) => (ctx: HitContext, id: number) => buildOurHit(ctx, spec, { id, time: '', actionId: 0 }, 200);
  const ven = (v: VendorKey, e: string) => (ctx: HitContext, id: number) => buildVendorHit(v, ctx, e, { id, time: '', actionId: 0 }, false);
  const rows: [string, number, (ctx: HitContext, id: number) => Hit, string, string | null][] = [
    ['15:58:02', 1, our({ kind: 'data', event: 'app_launch', vars: { launch_type: 'cold' } }), 'splash', null],
    ['15:58:02', 1, ven('firebase', 'app_launch'), 'splash', null],
    ['15:58:03', 1, ven('datadog', 'app_launch'), 'splash', null],
    ['15:58:04', 1, our({ kind: 'data', event: 'display' }), 'home', null],
    ['15:58:04', 1, ven('at', 'display'), 'home', null],
    ['15:58:31', 2, our({ kind: 'data', event: 'display', drop: ['page_name'] }), 'programme', 'c2'],
    ['15:58:32', 2, ven('broadpeak', 'manifest'), 'player', 'c2'],
    ['15:58:33', 2, ven('wizads', 'ad_request'), 'player', 'c2'],
    ['15:58:33', 2, our({ kind: 'pub', event: 'ad_request', vars: { ad_format: 'Preroll', ad_position: 'preroll', ad_id: 'fw_88c1e0', creative_id: 'cr_51002', caid: 'TF1_C2', vast_version: '4.2' } }), 'player', 'c2'],
    ['15:58:34', 2, ven('freewheel', 'ad_request'), 'player', 'c2'],
    ['15:58:35', 2, our({ kind: 'pub', event: 'start', vars: { ad_format: 'Preroll', ad_position: 'preroll', ad_id: 'fw_88c1e0', caid: 'TF1_C2' } }), 'player', 'c2'],
    ['15:58:39', 2, ven('mediametrie', 'play'), 'player', 'c2'],
  ];
  rows.forEach(([time, actionId, build, page, contentId]) => {
    push(time, actionId, build, page, contentId);
    const h = hits[hits.length - 1];
    if (h) { h.time = time; h.actionId = actionId; h.session = 'S-7F3A21'; }
  });
  return { hits, seq: seq + 2 };
}

export function createInitialData(): QaData {
  const base: QaData = {
    env: 'PREPROD', zoom: 100, overlay: null, clock: '', leftTab: 'fleet', leftTabsOrder: ['fleet', 'jdd', 'accounts', 'pairing'],
    inspectorTab: 'data', drawerTab: 'plan', drawerSize: 'closed',
    fleet: FLEET, builds: BUILDS, accounts: INITIAL_ACCOUNTS, tests: INITIAL_TESTS, anomalies: INITIAL_ANOMALIES, captures: INITIAL_CAPTURES, ecosystem: ECOSYSTEM,
    activeDeviceId: 'ip15', twinDeviceId: 's24', mode: 'simple', accountId: 'a2', currentTestId: 't2',
    orientation: 'portrait', network: 'wifi', lastOnlineNetwork: 'wifi', geo: 'FR', consent: 'accept', drmBypass: false,
    seq: 0, session: 'S-7F3A21', hits: [], queue: [],
    actions: [
      { id: 1, time: '15:58:02', label: 'Relancer l’app (cold start)', device: 'iPhone 15 Pro' },
      { id: 2, time: '15:58:31', label: 'Ouvrir « Grey’s Anatomy S21E04 »', device: 'iPhone 15 Pro' },
    ],
    currentActionId: 2, selectedHitId: null, hitFilter: 'all', hitView: 'json', tracks: ALL_TRACKS, search: '', oursOnly: false,
    channelFilter: 'all', sessionFilter: 'all', capturePaused: false, skipped: 0, dump: { web: false, tv: false },
    installs: [], jdd: { running: false, progress: {}, doneAt: null }, parallel: [],
    pairing: { code: 'K7Q4MZ', mode: 'auto', status: 'idle', pairedAt: null, tvDeviceId: 'livebox' },
    autoRun: { status: 'idle', progress: 0, box: 'witbe1', captures: [] },
    health: { cpu: 38, ram: 61, disk: 72, temp: 54, tick: 0 },
    anomalyDraft: null, verdictDraft: null, formatFilter: [],
    app: INITIAL_APP,
  };
  const { hits, seq } = seedHits(base);
  return { ...base, hits, seq };
}

type CoreKeys =
  | 'setOverlay' | 'setZoom' | 'tickClock' | 'setLeftTab' | 'moveLeftTab' | 'setInspectorTab' | 'openDrawer' | 'setDrawerSize' | 'toggleDrawer'
  | 'setEnv' | 'setActiveDevice' | 'setTwinDevice' | 'setMode' | 'setAccount' | 'setCurrentTest' | 'stepTest' | 'setOrientation' | 'rotate'
  | 'setNetwork' | 'cycleNetwork' | 'toggleOffline' | 'setGeo' | 'setConsent' | 'toggleDrm' | 'recordAction' | 'emit' | 'selectHit'
  | 'setHitFilter' | 'setHitView' | 'toggleTrack' | 'setSearch' | 'toggleOursOnly' | 'setChannelFilter' | 'setSessionFilter'
  | 'togglePauseCapture' | 'clearHits' | 'toggleDump' | 'tickDump';

export function createCoreSlice(set: SetFn, get: GetFn): Pick<QaActions, CoreKeys> {
  const act = (label: string) => get().recordAction(label);
  const launched = () => get().app.launched;
  return {
    setOverlay: (overlay) => set({ overlay }),
    setZoom: (z) => set({ zoom: Math.min(150, Math.max(70, Math.round(z))) }),
    tickClock: () => set({ clock: nowTime() }),
    setLeftTab: (leftTab) => set({ leftTab }),
    moveLeftTab: (from, to) => {
      const order = [...get().leftTabsOrder];
      const fi = order.indexOf(from);
      const ti = order.indexOf(to);
      if (fi < 0 || ti < 0 || fi === ti) return;
      order.splice(fi, 1);
      order.splice(ti, 0, from);
      set({ leftTabsOrder: order });
    },
    setInspectorTab: (inspectorTab) => set({ inspectorTab }),
    openDrawer: (drawerTab) => set((s: QaState) => ({ drawerTab, drawerSize: s.drawerSize === 'closed' ? 'open' : s.drawerSize })),
    setDrawerSize: (drawerSize) => set({ drawerSize }),
    toggleDrawer: () => set((s: QaState) => ({ drawerSize: s.drawerSize === 'closed' ? 'open' : 'closed' })),

    setEnv: (env) => {
      if (get().env === env) return;
      set({ env, verdictDraft: null, anomalyDraft: null });
      act(`Environnement → ${env === 'PREPROD' ? 'PRÉPROD' : 'PROD'}`);
      if (env === 'PROD') toast.warning('Environnement PROD : chaque hit sera signalé (medium_environment ≠ preprod).');
      else toast.success('Retour en PRÉPROD.');
    },
    setActiveDevice: (id) => {
      const s = get();
      const d = s.fleet.find(device => device.id === id);
      if (!d || d.id === s.activeDeviceId) return;
      if (d.status === 'hors_ligne') {
        toast.error(`${d.short} est hors ligne — prise en main impossible.`);
        return;
      }
      const twin = s.twinDeviceId === id ? s.activeDeviceId : s.twinDeviceId;
      const selectedBuild = s.builds.find(b => b.id === s.activeBuildId);
      set({ activeDeviceId: id, twinDeviceId: twin, activeBuildId: selectedBuild && compatible(d, selectedBuild) ? selectedBuild.id : null,
        verdictDraft: null, anomalyDraft: null, session: newSession(), app: { ...INITIAL_APP, launched: false, downloads: {} } });
      act(`Cible → ${d.short}`);
      toast.success(`Cible active : ${d.name}`);
    },
    setTwinDevice: (id) => {
      const s = get();
      if (id === s.activeDeviceId) return;
      const d = findDevice(s, id);
      if (d.status === 'hors_ligne') {
        toast.error(`${d.short} est hors ligne.`);
        return;
      }
      set({ twinDeviceId: id });
      act(`Jumeau → ${d.short}`);
    },
    setMode: (mode) => {
      const s = get();
      if (s.mode === mode) return;
      if (mode === 'parallele') {
        const picks = s.fleet.filter((d: FleetDevice) => d.id !== s.activeDeviceId && d.status !== 'hors_ligne' && d.installedBuild === EXPECTED_VERSION).slice(0, 3);
        set({ mode, parallel: picks.map((d: FleetDevice) => ({ deviceId: d.id, progress: 0, result: null })) });
        toast.info(`Mode parallèle : test courant lancé sur ${picks.length} cibles supplémentaires.`);
      } else {
        set({ mode, parallel: [] });
        if (mode === 'jumeaux') toast.info(`Mode jumeaux : gestes répliqués sur ${findDevice(s, s.twinDeviceId).short}.`);
      }
      act(`Mode → ${mode === 'simple' ? 'Simple' : mode === 'parallele' ? 'Parallèle' : 'Jumeaux'}`);
    },
    setAccount: (accountId) => {
      const acc = get().accounts.find((a) => a.id === accountId);
      if (!acc) return;
      set({ accountId });
      act(`Compte → ${acc.email}`);
      if (launched()) get().emit([{ kind: 'data', event: 'login', vars: { login_method: 'email', user_offer: acc.offer } }], { noise: ['firebase'] });
    },
    setCurrentTest: (currentTestId) => set({ currentTestId, verdictDraft: null }),
    stepTest: (delta) => {
      const s = get();
      const i = s.tests.findIndex((t) => t.id === s.currentTestId);
      const next = s.tests[(i + delta + s.tests.length) % s.tests.length];
      if (next) set({ currentTestId: next.id, verdictDraft: null });
    },
    setOrientation: (orientation) => {
      const s = get();
      const d = findDevice(s, s.activeDeviceId);
      if (d.frame === 'web' || d.frame === 'tv') {
        toast.info('Orientation non applicable sur cette cible.');
        return;
      }
      if (s.orientation === orientation) return;
      set({ orientation });
      act(`Pivoter → ${orientation}`);
      if (launched()) get().emit([{ kind: 'data', event: 'orientation_change' }]);
    },
    rotate: () => get().setOrientation(get().orientation === 'portrait' ? 'paysage' : 'portrait'),
    setNetwork: (network) => {
      const s = get();
      if (s.network === network) return;
      const wasOffline = s.network === 'offline';
      set({ network, lastOnlineNetwork: network === 'offline' ? s.network : network });
      act(`Réseau → ${NETWORK_LABEL[network]}`);
      if (wasOffline && network !== 'offline') {
        const ids = new Set(get().queue);
        if (ids.size) {
          set((st: QaState) => ({ queue: [], hits: st.hits.map((h: Hit) => (ids.has(h.id) ? { ...h, status: 200 } : h)) }));
          toast.success(`${ids.size} hit(s) en file renvoyé(s) au retour du réseau.`);
        }
      }
      if (network === 'offline') toast.warning('Hors ligne : les hits sont mis en file d’attente.');
      if (launched()) get().emit([{ kind: 'data', event: 'network_change', vars: { previous_network: s.network } }]);
    },
    cycleNetwork: () => {
      const i = NETWORK_CYCLE.indexOf(get().network);
      get().setNetwork(NETWORK_CYCLE[(i + 1) % NETWORK_CYCLE.length] ?? 'wifi');
    },
    toggleOffline: () => {
      const s = get();
      s.setNetwork(s.network === 'offline' ? s.lastOnlineNetwork ?? 'wifi' : 'offline');
    },
    setGeo: (geo) => {
      if (get().geo === geo) return;
      set({ geo });
      act(`Géoloc → ${geo}`);
      toast.info(`Géolocalisation simulée : ${geo} (bêta).`);
    },
    setConsent: (consent) => {
      set((s: QaState) => ({ consent, app: { ...s.app, cmpVisible: consent === 'deleted' && s.app.launched } }));
      act(consent === 'accept' ? 'Consentement → Tout accepter' : consent === 'refuse' ? 'Consentement → Tout refuser' : 'Consentement → Supprimé (CMP)');
      if (consent !== 'deleted' && launched()) get().emit([{ kind: 'data', event: 'consent_update' }]);
      if (consent === 'deleted') toast.info('Consentement supprimé : la CMP s’affiche dans l’app.');
    },
    toggleDrm: () => {
      const drmBypass = !get().drmBypass;
      set((s: QaState) => ({ drmBypass, app: { ...s.app, drmError: drmBypass ? false : s.app.drmError } }));
      act(drmBypass ? 'Bypass DRM activé' : 'Bypass DRM désactivé');
    },

    recordAction: (label) => {
      const s = get();
      const id = s.seq + 1;
      const device = findDevice(s, s.activeDeviceId).short;
      set({ seq: id, currentActionId: id, actions: [...s.actions, { id, time: nowTime(), label, device }].slice(-120) });
      return id;
    },
    emit: (specs, opts) => emitHits(set, get, specs, opts),
    selectHit: (selectedHitId) => set({ selectedHitId }),
    setHitFilter: (hitFilter) => set({ hitFilter }),
    setHitView: (hitView) => set({ hitView }),
    toggleTrack: (t) => set((s: QaState) => ({ tracks: s.tracks.includes(t) ? s.tracks.filter((x: HitTrack) => x !== t) : [...s.tracks, t] })),
    setSearch: (search) => set({ search }),
    toggleOursOnly: () => set((s: QaState) => ({ oursOnly: !s.oursOnly })),
    setChannelFilter: (channelFilter) => set({ channelFilter }),
    setSessionFilter: (sessionFilter) => set({ sessionFilter }),
    togglePauseCapture: () => {
      const capturePaused = !get().capturePaused;
      set({ capturePaused, skipped: capturePaused ? 0 : get().skipped });
      toast.info(capturePaused ? 'Capture des hits en pause.' : `Capture reprise (${get().skipped} hit(s) ignoré(s) pendant la pause).`);
    },
    clearHits: () => set({ hits: [], queue: [], selectedHitId: null, skipped: 0 }),
    toggleDump: (k) => {
      const dump = { ...get().dump, [k]: !get().dump[k] };
      set({ dump });
      toast.info(dump[k] ? `Dump Live ${k === 'web' ? 'Web (preprod.tf1.fr)' : 'TV (Livebox 7)'} démarré.` : `Dump Live ${k === 'web' ? 'Web' : 'TV'} arrêté.`);
    },
    tickDump: () => {
      const s = get();
      const kinds = (['web', 'tv'] as const).filter((k) => s.dump[k]);
      if (!kinds.length || s.capturePaused) return;
      let seq = s.seq;
      const time = nowTime();
      const out: Hit[] = kinds.map((k) => {
        const device = findDevice(s, k === 'web' ? 'chrome' : 'livebox');
        const ctx: HitContext = { ...ctxFor(s, device, k === 'web' ? '-LW' : '-LT'), channel: rand() > 0.5 ? 'TF1' : 'LCI', pageName: 'live', contentId: 'c3' };
        const meta = { id: ++seq, time, actionId: 0, source: (k === 'web' ? 'dump-web' : 'dump-tv') as Hit['source'] };
        const r = rand();
        if (r < 0.35) return buildOurHit(ctx, { kind: 'data', event: 'heartbeat', vars: { playback_mode: 'live' } }, meta, 200);
        if (r < 0.55) return buildVendorHit('mediametrie', ctx, 'live_tick', meta, false);
        if (r < 0.7) return buildVendorHit('at', ctx, 'live', meta, false);
        if (r < 0.85) return buildOurHit(ctx, { kind: 'pub', event: 'impression', vars: { ad_format: 'Squeeze', ad_position: 'live', ad_id: 'sq_44d0', creative_id: 'cr_7781' } }, meta, 200);
        return buildVendorHit('freewheel', ctx, 'ad_request', meta, false);
      });
      set({ seq, hits: [...s.hits, ...out].slice(-MAX_HITS) });
    },
  };
}
