// Types du store global (zustand) du QA Cockpit.
import type { OurHitSpec, VendorKey } from './hit-factory';
import type {
  AdFormat, Anomaly, AppScreen, Build, BuildStatus, Capture, Consent, EcoService, Env, Evidence, FleetDevice, GeoCode, Hit,
  HitTrack, MiniAppState, Network, Orientation, QaAction, RunMode, Severity, TestAccount, TestCase, Verdict,
} from './qa-types';

export type Overlay = null | 'cli' | 'help';
export type LeftTab = 'fleet' | 'jdd' | 'accounts' | 'pairing';
export type InspectorTab = 'data' | 'pub' | 'fil' | 'devtools';
export type DrawerTab = 'plan' | 'anomalies' | 'auto' | 'rapport' | 'sante';
export type DrawerSize = 'closed' | 'open' | 'tall';
export type HitFilter = 'all' | 'data' | 'pub';
export type HitView = 'json' | 'table' | 'raw';
export type PairMode = 'auto' | 'jetable' | 'manuel';
export type TvKey = 'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'play' | 'home';

export interface InstallJob {
  connected?: boolean;
  deviceId: string;
  buildId: string;
  version: string;
  env: 'preprod' | 'prod';
  progress: number;
  warning: string | null;
}

export interface JddJob {
  running: boolean;
  progress: Record<string, number>;
  doneAt: string | null;
}

export interface ParallelRun {
  deviceId: string;
  progress: number;
  result: Verdict | null;
}

export interface AnomalyDraft {
  title: string;
  severity: Severity;
  testKey: string;
  device: string;
  build: string;
  steps: string[];
  logs: string;
  evidence: Evidence[];
}

export interface PairingState {
  code: string;
  mode: PairMode;
  status: 'idle' | 'pending' | 'paired';
  pairedAt: string | null;
  tvDeviceId: string;
}

export interface AutoRun {
  status: 'idle' | 'running' | 'done';
  progress: number;
  box: string;
  captures: string[];
}

export interface HealthState {
  cpu: number;
  ram: number;
  disk: number;
  temp: number;
  tick: number;
}

export interface EmitOptions {
  noise?: VendorKey[];
  noiseFirst?: VendorKey[];
}

export interface QaData {
  // Global / UI
  env: Env;
  zoom: number;
  overlay: Overlay;
  clock: string;
  leftTab: LeftTab;
  leftTabsOrder: LeftTab[];
  inspectorTab: InspectorTab;
  drawerTab: DrawerTab;
  drawerSize: DrawerSize;
  // Données métier
  fleet: FleetDevice[];
  builds: Build[];
  accounts: TestAccount[];
  tests: TestCase[];
  anomalies: Anomaly[];
  captures: Capture[];
  ecosystem: EcoService[];
  // Contexte de test
  activeDeviceId: string;
  twinDeviceId: string;
  mode: RunMode;
  accountId: string;
  currentTestId: string;
  orientation: Orientation;
  network: Network;
  lastOnlineNetwork: Network;
  geo: GeoCode;
  consent: Consent;
  drmBypass: boolean;
  // Hits & actions
  seq: number;
  session: string;
  hits: Hit[];
  queue: number[];
  actions: QaAction[];
  currentActionId: number;
  selectedHitId: number | null;
  hitFilter: HitFilter;
  hitView: HitView;
  tracks: HitTrack[];
  search: string;
  oursOnly: boolean;
  channelFilter: string;
  sessionFilter: string;
  capturePaused: boolean;
  skipped: number;
  dump: { web: boolean; tv: boolean };
  // Jobs
  installs: InstallJob[];
  jdd: JddJob;
  parallel: ParallelRun[];
  pairing: PairingState;
  autoRun: AutoRun;
  health: HealthState;
  anomalyDraft: AnomalyDraft | null;
  verdictDraft: { execution: string; session: string; testId: string; testKey: string; evidences: number; verdict: Verdict; comment: string } | null;
  formatFilter: AdFormat[];
  // Mini-app TF1+
  app: MiniAppState;
}

export interface QaActions {
  // UI
  setOverlay: (o: Overlay) => void;
  setZoom: (z: number) => void;
  tickClock: () => void;
  setLeftTab: (t: LeftTab) => void;
  moveLeftTab: (from: LeftTab, to: LeftTab) => void;
  setInspectorTab: (t: InspectorTab) => void;
  openDrawer: (t: DrawerTab) => void;
  setDrawerSize: (s: DrawerSize) => void;
  toggleDrawer: () => void;
  // Contexte
  setEnv: (e: Env) => void;
  setActiveDevice: (id: string) => void;
  setTwinDevice: (id: string) => void;
  setMode: (m: RunMode) => void;
  setAccount: (id: string) => void;
  setCurrentTest: (id: string) => void;
  stepTest: (delta: number) => void;
  setOrientation: (o: Orientation) => void;
  rotate: () => void;
  setNetwork: (n: Network) => void;
  cycleNetwork: () => void;
  toggleOffline: () => void;
  setGeo: (g: GeoCode) => void;
  setConsent: (c: Consent) => void;
  toggleDrm: () => void;
  // Hits
  recordAction: (label: string) => number;
  emit: (specs: OurHitSpec[], opts?: EmitOptions) => void;
  selectHit: (id: number | null) => void;
  setHitFilter: (f: HitFilter) => void;
  setHitView: (v: HitView) => void;
  toggleTrack: (t: HitTrack) => void;
  setSearch: (q: string) => void;
  toggleOursOnly: () => void;
  setChannelFilter: (c: string) => void;
  setSessionFilter: (s: string) => void;
  togglePauseCapture: () => void;
  clearHits: () => void;
  toggleDump: (k: 'web' | 'tv') => void;
  tickDump: () => void;
  // Flotte, builds, pipeline
  toggleKeepAlive: (id: string) => void;
  startInstall: (deviceId: string, buildId: string, connected?: boolean) => void | Promise<void>;
  tickInstalls: () => void;
  moveBuild: (buildId: string, to: BuildStatus) => void;
  tickPipeline: () => void;
  // Comptes / JDD / paiement / appairage
  simulateReset: () => void;
  startJdd: () => void;
  tickJdd: () => void;
  resetFree: () => void;
  generatePairCode: () => void;
  setPairMode: (m: PairMode) => void;
  setPairTv: (id: string) => void;
  pairTv: () => void;
  setFormatFilter: (f: AdFormat[]) => void;
  // Preuves, anomalies, verdicts
  capture: (kind: 'image' | 'video') => void;
  openAnomalyDraft: () => void;
  updateAnomalyDraft: (patch: Partial<AnomalyDraft>) => void;
  discardAnomalyDraft: () => void;
  submitAnomaly: (preview: { draft: AnomalyDraft; jira: boolean; slack: boolean }) => Promise<void>;
  openVerdict: (verdict?: Verdict) => void;
  updateVerdictDraft: (patch: Partial<{ verdict: Verdict; comment: string }>) => void;
  cancelVerdict: () => void;
  confirmVerdict: (preview: NonNullable<QaData['verdictDraft']>, publish?: () => Promise<void>) => Promise<void>;
  tickParallel: () => void;
  startAutoRun: (box: string) => void;
  tickAutoRun: () => void;
  tickHealth: () => void;
  // Mini-app
  launchApp: (cold: boolean) => void;
  navigate: (screen: AppScreen) => void;
  openContent: (contentId: string) => void;
  openRandomContent: () => void;
  togglePlay: () => void;
  seek: (position: number) => void;
  tickPlayback: () => void;
  skipAd: () => void;
  adClick: () => void;
  returnFromExternal: () => void;
  closePauseAd: () => void;
  cmpChoice: (c: Consent) => void;
  startDownload: (contentId: string) => void;
  tickDownloads: () => void;
  playOffline: (contentId: string) => void;
  openPaywall: () => void;
  purchase: () => void;
  closePaywall: () => void;
  tvKey: (k: TvKey) => void;
  back: () => void;
  clearCache: () => void;
}

export type QaState = Omit<QaData, 'ecosystem'> & QaActions & import('./store-releases').ReleaseSlice & import('./store-integrations').IntegrationSlice & import('./store-workbench').WorkbenchSlice;
export type SetFn = (partial: Partial<QaState> | ((s: QaState) => Partial<QaState>)) => void;
export type GetFn = () => QaState;
