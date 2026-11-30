// Types du TF1+ QA Cockpit — partagés par la couche de données simulée, le store et l'UI.

export type Env = 'PREPROD' | 'PROD';
export type Orientation = 'portrait' | 'paysage';
export type Network = 'wifi' | '4g' | '3g' | 'offline';
export type GeoCode = 'FR' | 'DOM' | 'BE' | 'CH' | 'LU' | 'MC' | 'UK' | 'US';
export type Consent = 'accept' | 'refuse' | 'deleted';
export type RunMode = 'simple' | 'parallele' | 'jumeaux';
export type Platform = 'mobile' | 'web' | 'tv';
export type FrameKind = 'phone' | 'tablet' | 'web' | 'tv';
export type DeviceStatus = 'dispo' | 'en_test' | 'hors_ligne';
export type QaProfile = 'Data' | 'Pub' | 'Player' | 'Fonctionnel';
export type BuildChannel = 'Firebase' | 'TestFlight' | 'IPTV' | 'Web';

export interface UsageEntry {
  when: string;
  who: string;
  what: string;
}

export interface FleetDevice {
  id: string;
  name: string;
  short: string;
  platform: Platform;
  frame: FrameKind;
  kind: string;
  os: string;
  osVersion: string;
  browser: string | null;
  provider: string | null;
  buildTarget: string;
  channel: BuildChannel;
  location: string;
  battery: number | null;
  installedBuild: string | null;
  status: DeviceStatus;
  keepAlive: boolean;
  profiles: QaProfile[];
  history: UsageEntry[];
}

export type BuildStatus = 'en_cours' | 'livre' | 'en_test' | 'bloque' | 'go_prod' | 'no_go';

export interface Build {
  id: string;
  version: string;
  number: string;
  target: string;
  platform: Platform;
  channel: BuildChannel;
  env: 'preprod' | 'prod';
  branch: string;
  date: string;
  status: BuildStatus;
  note: string;
  progress: number | null;
  size: string;
}

export type ServiceStatus = 'ok' | 'degrade' | 'ko';

export interface EcoService {
  id: string;
  name: string;
  role: string;
  status: ServiceStatus;
  latency: number;
  detail: string;
}

export interface Capture {
  id: number;
  kind: 'image' | 'video';
  label: string;
  time: string;
  device: string;
  image: string;
  size: string;
}

export type AdFormat =
  | 'Preroll'
  | 'Midroll'
  | 'Postroll'
  | 'Pause Ad'
  | 'Sponsoring'
  | 'Squeeze'
  | 'Display'
  | 'Interactive';

export type Channel = 'TF1' | 'TMC' | 'TFX' | 'LCI' | 'TF1 Séries Films' | 'TF1+';

export interface Content {
  id: string;
  title: string;
  type: 'Replay' | 'Direct' | 'Film' | 'Clip' | 'VOD Premium';
  channel: Channel;
  formats: AdFormat[];
  geo: GeoCode[];
  dl: boolean;
  premium: boolean;
  source: string;
  image: string;
  duration: number;
  synopsis: string;
}

export type Offer = 'Free' | 'Premium' | 'Premium+' | 'Famille';
export type AccountState = 'actif' | 'expire' | 'attente_reset';

export interface TestAccount {
  id: string;
  email: string;
  offer: Offer;
  state: AccountState;
  warm: number;
  note: string;
}

export type Verdict = 'PASS' | 'FAIL' | 'BLOQUE' | 'A_FAIRE';

export interface TestCase {
  id: string;
  key: string;
  title: string;
  domain: 'Data' | 'Pub';
  device: string;
  contentId: string | null;
  steps: string[];
  expectedEvents: string[];
  expectedVars: Record<string, string>;
  verdict: Verdict;
  executedAt: string | null;
  anomaly: string | null;
  comment: string;
}

export type Severity = 'Bloquante' | 'Critique' | 'Majeure' | 'Mineure';
export type AnomalyStatus = 'Ouverte' | 'En cours' | 'Corrigée';

export interface Evidence {
  kind: 'image' | 'video' | 'log';
  label: string;
}

export interface Anomaly {
  key: string;
  title: string;
  severity: Severity;
  status: AnomalyStatus;
  device: string;
  build: string;
  testKey: string;
  steps: string[];
  logs: string;
  evidence: Evidence[];
  created: string;
  reporter: string;
  jira: boolean;
  slack: boolean;
}

export type HitKind = 'data' | 'pub';
export type HitTrack = 'App' | 'TagCo' | 'Pub' | 'Mesure' | 'Réseau' | 'Tiers';
export type HitValue = string | number | boolean | null;
export type HitStatus = 200 | 204 | 403 | 'queued';

export interface Hit {
  id: number;
  time: string;
  kind: HitKind;
  track: HitTrack;
  event: string;
  name: string;
  vendor: string;
  ours: boolean;
  host: string;
  method: 'GET' | 'POST';
  url: string;
  status: HitStatus;
  payload: Record<string, HitValue>;
  missing: string[];
  envWarn: boolean;
  channel: string;
  session: string;
  device: string;
  actionId: number;
  source: 'cockpit' | 'dump-web' | 'dump-tv';
}

export interface QaAction {
  id: number;
  time: string;
  label: string;
  device: string;
}

export interface AdState {
  format: AdFormat;
  position: string;
  index: number;
  total: number;
  t: number;
  duration: number;
  adId: string;
  creativeId: string;
  caid: string;
  skippable: boolean;
  quartiles: string[];
  advertiser: string;
}

export type AppScreen = 'home' | 'live' | 'downloads' | 'account' | 'player' | 'tvpair';

export interface MiniAppState {
  launched: boolean;
  screen: AppScreen;
  contentId: string | null;
  playing: boolean;
  position: number;
  ad: AdState | null;
  pod: { format: AdFormat; position: string; total: number; index: number } | null;
  pauseAd: boolean;
  squeeze: number;
  sponsoring: number;
  external: boolean;
  paywall: null | 'sheet' | 'done';
  downloads: Record<string, number>;
  loggedIn: boolean;
  cmpVisible: boolean;
  offlinePlay: boolean;
  tvFocus: number;
  postrollDone: boolean;
  started: boolean;
  midrollDone: boolean;
  geoBlocked: boolean;
  drmError: boolean;
  adsServed: number;
  jingles: number;
}

export interface KbArticle {
  id: string;
  title: string;
  tags: string[];
  body: string;
}

export interface AdBreak {
  channel: Channel;
  time: string;
  duration: string;
  spots: number;
  kind: string;
}

export interface ScheduledFormat {
  when: string;
  program: string;
  format: AdFormat;
  advertiser: string;
  source: string;
}

export interface PipelineMove {
  buildId: string;
  to: BuildStatus;
}
