// Données simulées — flotte de devices, builds PRÉPROD, écosystème et captures.
import type { Build, BuildStatus, Capture, EcoService, FleetDevice } from './qa-types';

export const EXPECTED_VERSION = '4.62.0-rc3';
export const EXPECTED_SHORT = '4.62.0';
export const CAMPAIGN = {
  plan: 'TFP-QA-4620',
  execution: 'TFP-EX-1187',
  name: 'TF1+ 4.62.0 — Non-régression Data & Pub',
  tool: 'Xray × Wiztower',
  sprint: 'Sprint 48',
  lastReset: 'lundi 23 novembre 2026 · 06:00',
  nextReset: 'lundi 30 novembre 2026 · 06:00',
  nextResetIn: 'demain',
};

const h = (when: string, who: string, what: string) => ({ when, who, what });

export const FLEET: FleetDevice[] = [
  { id: 'ip15', name: 'iPhone 15 Pro', short: 'iPhone 15 Pro', platform: 'mobile', frame: 'phone', kind: 'Réel physique', os: 'iOS', osVersion: '17.5', browser: null, provider: 'Apple', buildTarget: 'iOS', channel: 'TestFlight', location: 'Poste QA-03 · USB', battery: 82, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: true, profiles: ['Data', 'Pub', 'Player'], history: [h('29/11 15:12', 'M. Laurent', 'T-301 Lancement à froid — PASS'), h('28/11 17:40', 'S. Benali', 'Install rc3 (TestFlight)'), h('27/11 10:05', 'M. Laurent', 'Campagne Pub — Preroll')] },
  { id: 's24', name: 'Samsung Galaxy S24', short: 'Galaxy S24', platform: 'mobile', frame: 'phone', kind: 'Réel physique', os: 'Android', osVersion: '14', browser: null, provider: 'Samsung', buildTarget: 'Android', channel: 'Firebase', location: 'Poste QA-03 · USB', battery: 17, installedBuild: '4.62.0-rc3', status: 'en_test', keepAlive: false, profiles: ['Data', 'Fonctionnel'], history: [h('29/11 14:30', 'S. Benali', 'T-307 Download-to-go — FAIL'), h('28/11 09:15', 'S. Benali', 'Install rc3 (Firebase)')] },
  { id: 'ipad', name: 'iPad Air M2', short: 'iPad Air M2', platform: 'mobile', frame: 'tablet', kind: 'Réel physique', os: 'iPadOS', osVersion: '17.5', browser: null, provider: 'Apple', buildTarget: 'iOS', channel: 'TestFlight', location: 'Poste QA-05 · Wi-Fi', battery: 64, installedBuild: '4.62.0-rc2', status: 'dispo', keepAlive: false, profiles: ['Player', 'Fonctionnel'], history: [h('26/11 11:20', 'A. Moreau', 'Install rc2 (TestFlight)')] },
  { id: 'px8', name: 'Google Pixel 8', short: 'Pixel 8', platform: 'mobile', frame: 'phone', kind: 'Réel remote · BrowserStack', os: 'Android', osVersion: '15', browser: null, provider: 'BrowserStack', buildTarget: 'Android', channel: 'Firebase', location: 'BrowserStack · Francfort', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: false, profiles: ['Data', 'Pub'], history: [h('29/11 11:02', 'M. Laurent', 'Session 25 min — TagCo')] },
  { id: 'ip13', name: 'iPhone 13', short: 'iPhone 13', platform: 'mobile', frame: 'phone', kind: 'Réel remote · BrowserStack', os: 'iOS', osVersion: '17.6', browser: null, provider: 'BrowserStack', buildTarget: 'iOS', channel: 'TestFlight', location: 'BrowserStack · Londres', battery: null, installedBuild: '4.62.0-rc3', status: 'en_test', keepAlive: false, profiles: ['Pub'], history: [h('29/11 15:40', 'J. Petit', 'T-304 Pause Ad — FAIL')] },
  { id: 'sim15', name: 'Simulateur iPhone 15', short: 'Sim. iPhone 15', platform: 'mobile', frame: 'phone', kind: 'Simulé · Xcode', os: 'iOS', osVersion: '17.5', browser: 'Safari 17', provider: 'Xcode 15.4', buildTarget: 'iOS', channel: 'TestFlight', location: 'Mac mini QA-01', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: false, profiles: ['Fonctionnel'], history: [h('25/11 16:00', 'A. Moreau', 'Smoke test accueil')] },
  { id: 'emu7', name: 'Émulateur Pixel 7', short: 'Ému. Pixel 7', platform: 'mobile', frame: 'phone', kind: 'Simulé · Android Studio', os: 'Android', osVersion: '14', browser: 'Chrome 125', provider: 'AVD', buildTarget: 'Android', channel: 'Firebase', location: 'Poste QA-02', battery: null, installedBuild: '4.62.0-rc1', status: 'hors_ligne', keepAlive: false, profiles: ['Fonctionnel'], history: [h('22/11 10:30', 'S. Benali', 'Install rc1 (Firebase)')] },
  { id: 'chrome', name: 'Chrome 125 · macOS 14.5', short: 'Chrome 125', platform: 'web', frame: 'web', kind: 'Web local', os: 'macOS', osVersion: '14.5', browser: 'Chrome 125', provider: 'Local', buildTarget: 'Web', channel: 'Web', location: 'Poste QA-03', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: false, profiles: ['Data', 'Pub', 'Player'], history: [h('29/11 13:10', 'M. Laurent', 'Dump Live Web TF1')] },
  { id: 'firefox', name: 'Firefox 126 · Windows 11', short: 'Firefox 126', platform: 'web', frame: 'web', kind: 'Web remote · BrowserStack', os: 'Windows', osVersion: '11', browser: 'Firefox 126', provider: 'BrowserStack', buildTarget: 'Web', channel: 'Web', location: 'BrowserStack · Paris', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: false, profiles: ['Data'], history: [h('28/11 15:30', 'J. Petit', 'Plan de marquage page programme')] },
  { id: 'safari', name: 'Safari 17 · macOS 14', short: 'Safari 17', platform: 'web', frame: 'web', kind: 'Web remote · BrowserStack', os: 'macOS', osVersion: '14.4', browser: 'Safari 17', provider: 'BrowserStack', buildTarget: 'Web', channel: 'Web', location: 'BrowserStack · Paris', battery: null, installedBuild: '4.62.0-rc2', status: 'en_test', keepAlive: false, profiles: ['Pub', 'Player'], history: [h('29/11 15:55', 'A. Moreau', 'Midroll FairPlay')] },
  { id: 'sample', name: 'Player Sample · Chrome 125', short: 'Player Sample', platform: 'web', frame: 'web', kind: 'Player Sample', os: 'macOS', osVersion: '14.5', browser: 'Chrome 125', provider: 'Player 7.12.0', buildTarget: 'Web', channel: 'Web', location: 'Poste QA-03', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: true, profiles: ['Player', 'Pub'], history: [h('29/11 09:45', 'M. Laurent', 'VAST 4.2 — FreeWheel sandbox')] },
  { id: 'livebox', name: 'Livebox 7 (Orange)', short: 'Livebox 7', platform: 'tv', frame: 'tv', kind: 'Box FAI', os: 'Orange OS', osVersion: '7.4', browser: null, provider: 'Orange', buildTarget: 'Orange', channel: 'IPTV', location: 'Salle TV · Banc 1', battery: null, installedBuild: '4.62.0-rc3', status: 'en_test', keepAlive: true, profiles: ['Player', 'Pub'], history: [h('29/11 14:00', 'J. Petit', 'DRM Widevine — Bloqué')] },
  { id: 'sfr', name: 'SFR Box 8', short: 'SFR Box 8', platform: 'tv', frame: 'tv', kind: 'Box FAI', os: 'SFR TV', osVersion: '8.2', browser: null, provider: 'SFR', buildTarget: 'SFR', channel: 'IPTV', location: 'Salle TV · Banc 1', battery: null, installedBuild: '4.62.0-rc2', status: 'dispo', keepAlive: false, profiles: ['Fonctionnel'], history: [h('27/11 10:10', 'A. Moreau', 'Install rc2 (IPTV)')] },
  { id: 'freebox', name: 'Freebox Pop', short: 'Freebox Pop', platform: 'tv', frame: 'tv', kind: 'Box FAI', os: 'Android TV', osVersion: '11', browser: null, provider: 'Free', buildTarget: 'Free', channel: 'IPTV', location: 'Salle TV · Banc 2', battery: null, installedBuild: '4.62.0-rc3', status: 'hors_ligne', keepAlive: false, profiles: ['Player'], history: [h('28/11 18:00', 'S. Benali', 'Perte réseau box')] },
  { id: 'bbox', name: 'Bbox 4K (Bouygues)', short: 'Bbox 4K', platform: 'tv', frame: 'tv', kind: 'Box FAI', os: 'Android TV', osVersion: '12', browser: null, provider: 'Bouygues', buildTarget: 'Bouygues', channel: 'IPTV', location: 'Salle TV · Banc 2', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: false, profiles: ['Data'], history: [h('28/11 11:30', 'J. Petit', 'Hits Direct TF1')] },
  { id: 'appletv', name: 'Apple TV 4K', short: 'Apple TV 4K', platform: 'tv', frame: 'tv', kind: 'Streaming', os: 'tvOS', osVersion: '17.5', browser: null, provider: 'Apple', buildTarget: 'tvOS', channel: 'TestFlight', location: 'Salle TV · Banc 3', battery: null, installedBuild: '4.62.0-rc2', status: 'dispo', keepAlive: false, profiles: ['Player', 'Pub'], history: [h('27/11 16:20', 'M. Laurent', 'Install rc2 (TestFlight)')] },
  { id: 'firetv', name: 'Fire TV Stick 4K Max', short: 'Fire TV 4K Max', platform: 'tv', frame: 'tv', kind: 'Streaming', os: 'Fire OS', osVersion: '8', browser: null, provider: 'Amazon', buildTarget: 'Fire OS', channel: 'IPTV', location: 'Salle TV · Banc 3', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: true, profiles: ['Pub'], history: [h('29/11 12:00', 'J. Petit', 'Keep-Alive activé')] },
  { id: 'gtv', name: 'Chromecast avec Google TV', short: 'Chromecast GTV', platform: 'tv', frame: 'tv', kind: 'Streaming', os: 'Google TV', osVersion: '12', browser: null, provider: 'Google', buildTarget: 'Google TV', channel: 'IPTV', location: 'Salle TV · Banc 3', battery: null, installedBuild: '4.62.0-rc3', status: 'en_test', keepAlive: false, profiles: ['Data', 'Player'], history: [h('29/11 15:20', 'A. Moreau', 'Mesure Médiamétrie')] },
  { id: 'tizen', name: 'Samsung QE55 · Tizen 7', short: 'Samsung Tizen', platform: 'tv', frame: 'tv', kind: 'TV connectée · découverte Wizads', os: 'Tizen', osVersion: '7.0', browser: null, provider: 'Samsung', buildTarget: 'Tizen', channel: 'IPTV', location: 'Salle TV · Mur', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: false, profiles: ['Pub'], history: [h('28/11 14:45', 'J. Petit', 'Découverte Wizads auto')] },
  { id: 'webos', name: 'LG OLED C3 · webOS 23', short: 'LG webOS', platform: 'tv', frame: 'tv', kind: 'TV connectée · découverte Wizads', os: 'webOS', osVersion: '23', browser: null, provider: 'LG', buildTarget: 'webOS', channel: 'IPTV', location: 'Salle TV · Mur', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: false, profiles: ['Pub', 'Data'], history: [h('28/11 14:46', 'J. Petit', 'Découverte Wizads auto')] },
  { id: 'witbe1', name: 'Witbe #1 · Livebox 7', short: 'Witbe #1', platform: 'tv', frame: 'tv', kind: 'Witbe', os: 'Orange OS', osVersion: '7.4', browser: null, provider: 'Witbe Lab', buildTarget: 'Orange', channel: 'IPTV', location: 'Witbe Lab · Boulogne', battery: null, installedBuild: '4.62.0-rc3', status: 'en_test', keepAlive: true, profiles: ['Player'], history: [h('29/11 06:30', 'Robot', 'Scénario nuit — 12/12 OK')] },
  { id: 'witbe2', name: 'Witbe #2 · SFR Box 8', short: 'Witbe #2', platform: 'tv', frame: 'tv', kind: 'Witbe', os: 'SFR TV', osVersion: '8.2', browser: null, provider: 'Witbe Lab', buildTarget: 'SFR', channel: 'IPTV', location: 'Witbe Lab · Boulogne', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: true, profiles: ['Player'], history: [h('29/11 06:30', 'Robot', 'Scénario nuit — 11/12 OK')] },
  { id: 'witbe3', name: 'Witbe #3 · Freebox Delta', short: 'Witbe #3', platform: 'tv', frame: 'tv', kind: 'Witbe', os: 'Freebox OS', osVersion: '4.8', browser: null, provider: 'Witbe Lab', buildTarget: 'Free', channel: 'IPTV', location: 'Witbe Lab · Boulogne', battery: null, installedBuild: '4.62.0-rc3', status: 'dispo', keepAlive: true, profiles: ['Player'], history: [h('29/11 06:30', 'Robot', 'Scénario nuit — 12/12 OK')] },
  { id: 'witbe4', name: 'Witbe #4 · Bbox 4K', short: 'Witbe #4', platform: 'tv', frame: 'tv', kind: 'Witbe', os: 'Android TV', osVersion: '12', browser: null, provider: 'Witbe Lab', buildTarget: 'Bouygues', channel: 'IPTV', location: 'Witbe Lab · Boulogne', battery: null, installedBuild: '4.62.0-rc2', status: 'hors_ligne', keepAlive: false, profiles: ['Player'], history: [h('29/11 06:30', 'Robot', 'Scénario nuit — échec connexion')] },
];

const b = (
  id: string, version: string, number: string, target: string, platform: Build['platform'], channel: Build['channel'],
  status: BuildStatus, date: string, note: string, progress: number | null = null, env: Build['env'] = 'preprod',
): Build => ({ id, version, number, target, platform, channel, env, branch: env === 'prod' ? 'master' : 'release/4.62', date, status, note, progress, size: platform === 'tv' ? '38 Mo' : platform === 'web' ? '—' : '142 Mo' });

export const BUILDS: Build[] = [
  b('and-rc4', '4.62.0-rc4', '8861', 'Android', 'mobile', 'Firebase', 'en_cours', '29/11 16:02', 'CI Bitrise — compilation', 62),
  b('tvos-rc3', '4.62.0-rc3', '2207', 'tvOS', 'tv', 'TestFlight', 'en_cours', '29/11 15:48', 'Revue TestFlight en attente', 35),
  b('web-rc3', '4.62.0-rc3', 'w-1532', 'Web', 'web', 'Web', 'livre', '29/11 09:30', 'Déployé sur preprod.tf1.fr'),
  b('fire-rc3', '4.62.0-rc3', '5410', 'Fire OS', 'tv', 'IPTV', 'livre', '28/11 18:10', 'Amazon App Tester'),
  b('free-rc3', '4.62.0-rc3', '7720', 'Free', 'tv', 'IPTV', 'livre', '28/11 17:55', 'Store Freebox recette'),
  b('ios-rc3', '4.62.0-rc3', '3142', 'iOS', 'mobile', 'TestFlight', 'en_test', '28/11 17:20', 'Campagne TFP-EX-1187'),
  b('and-rc3', '4.62.0-rc3', '8850', 'Android', 'mobile', 'Firebase', 'en_test', '28/11 09:05', 'Campagne TFP-EX-1187'),
  b('gtv-rc3', '4.62.0-rc3', '6031', 'Google TV', 'tv', 'IPTV', 'en_test', '28/11 12:40', 'Mesure Médiamétrie en cours'),
  b('bbox-rc3', '4.62.0-rc3', '7301', 'Bouygues', 'tv', 'IPTV', 'en_test', '28/11 11:00', 'Hits Direct OK'),
  b('tizen-rc3', '4.62.0-rc3', 't-912', 'Tizen', 'tv', 'IPTV', 'livre', '28/11 14:30', 'Samsung Seller Office'),
  b('webos-rc3', '4.62.0-rc3', 'l-455', 'webOS', 'tv', 'IPTV', 'livre', '28/11 14:31', 'LG Seller Lounge'),
  b('lb-rc3', '4.62.0-rc3', '9104', 'Orange', 'tv', 'IPTV', 'bloque', '28/11 16:00', 'DRM Widevine L1 KO — TFP-4799'),
  b('sfr-rc3', '4.62.0-rc3', '7702', 'SFR', 'tv', 'IPTV', 'livre', '29/11 08:15', 'Livraison FAI SFR'),
  b('sfr-rc2', '4.62.0-rc2', '7688', 'SFR', 'tv', 'IPTV', 'en_test', '26/11 10:00', 'Remplacé par rc3'),
  b('tvos-rc2', '4.62.0-rc2', '2195', 'tvOS', 'tv', 'TestFlight', 'livre', '26/11 14:00', 'Validé smoke test'),
  b('ios-rc2', '4.62.0-rc2', '3130', 'iOS', 'mobile', 'TestFlight', 'no_go', '26/11 15:21', 'Midroll : quartiles manquants'),
  b('and-rc2', '4.62.0-rc2', '8840', 'Android', 'mobile', 'Firebase', 'no_go', '26/11 14:03', 'Crash lecteur DRM'),
  b('web-rc2', '4.62.0-rc2', 'w-1519', 'Web', 'web', 'Web', 'no_go', '26/11 11:00', 'Consentement non propagé'),
  b('and-rc1', '4.62.0-rc1', '8812', 'Android', 'mobile', 'Firebase', 'no_go', '24/11 09:12', 'Crash au cold start'),
  b('ios-rc1', '4.62.0-rc1', '3121', 'iOS', 'mobile', 'TestFlight', 'no_go', '24/11 10:02', 'Paywall StoreKit KO'),
  b('ios-prod', '4.61.2', '3098', 'iOS', 'mobile', 'TestFlight', 'go_prod', '20/11 18:55', 'En production', null, 'prod'),
  b('and-prod', '4.61.2', '8790', 'Android', 'mobile', 'Firebase', 'go_prod', '20/11 18:40', 'En production', null, 'prod'),
  b('web-prod', '4.61.2', 'w-1490', 'Web', 'web', 'Web', 'go_prod', '20/11 19:10', 'En production', null, 'prod'),
];

export const PIPELINE_COLUMNS: { status: BuildStatus; label: string }[] = [
  { status: 'en_cours', label: 'En cours' },
  { status: 'livre', label: 'Livré' },
  { status: 'en_test', label: 'En test' },
  { status: 'bloque', label: 'Bloqué' },
  { status: 'go_prod', label: 'Go prod' },
  { status: 'no_go', label: 'No go' },
];

export const ECOSYSTEM: EcoService[] = [
  { id: 'bstack', name: 'BrowserStack', role: 'Devices remote', status: 'degrade', latency: 182, detail: 'Capacité 4/5 sessions · file : 2' },
  { id: 'witbe', name: 'Witbe', role: 'Robots box TV', status: 'ok', latency: 64, detail: '3/4 box en ligne' },
  { id: 'wizads', name: 'Wizads', role: 'Décision pub', status: 'ok', latency: 41, detail: 'Décisionnel preprod v3.8' },
  { id: 'tars', name: 'TARS', role: 'Tests auto', status: 'ok', latency: 58, detail: '12 jobs · 0 en erreur' },
  { id: 'datadog', name: 'Datadog', role: 'Observabilité', status: 'ok', latency: 33, detail: 'RUM + APM preprod' },
  { id: 'freewheel', name: 'FreeWheel', role: 'Ad server', status: 'ok', latency: 77, detail: 'Network 7cee0 · sandbox' },
  { id: 'broadpeak', name: 'Broadpeak', role: 'CDN / SSAI', status: 'degrade', latency: 240, detail: 'Latence manifest élevée (Direct)' },
  { id: 'xray', name: 'Xray / Jira', role: 'Plan de test', status: 'ok', latency: 120, detail: 'Synchro TFP-EX-1187 OK' },
  { id: 'slack', name: 'Slack', role: 'Communication', status: 'ok', latency: 52, detail: '#qa-tf1plus · #pub-formats' },
];

export const INITIAL_CAPTURES: Capture[] = [
  { id: 5, kind: 'image', label: 'Pause Ad doublée — Koh-Lanta', time: '29/11 15:41', device: 'iPhone 13', image: '/images/koh-lanta.jpg', size: '412 Ko' },
  { id: 4, kind: 'video', label: 'Midroll 10:00 — 60 s', time: '29/11 15:02', device: 'iPhone 15 Pro', image: '/images/star-academy.jpg', size: '8,4 Mo' },
  { id: 3, kind: 'image', label: 'GEO_403 Belgique', time: '29/11 14:48', device: 'Galaxy S24', image: '/images/greys.jpg', size: '388 Ko' },
  { id: 2, kind: 'image', label: 'Paywall sandbox StoreKit', time: '29/11 11:20', device: 'iPhone 15 Pro', image: '/images/the-office.jpg', size: '356 Ko' },
  { id: 1, kind: 'image', label: 'Direct LCI — squeeze', time: '29/11 10:05', device: 'Livebox 7', image: '/images/lci.jpg', size: '501 Ko' },
];

export const BUILD_STATUS_LABEL: Record<BuildStatus, string> = {
  en_cours: 'En cours',
  livre: 'Livré',
  en_test: 'En test',
  bloque: 'Bloqué',
  go_prod: 'Go prod',
  no_go: 'No go',
};
