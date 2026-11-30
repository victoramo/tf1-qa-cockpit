// Données simulées — catalogue JDD, comptes de test, plan de test Xray, anomalies, base de connaissances.
import type { AdBreak, AdFormat, Anomaly, Content, GeoCode, KbArticle, ScheduledFormat, TestAccount, TestCase } from './qa-types';

export const AD_FORMATS: AdFormat[] = ['Preroll', 'Midroll', 'Postroll', 'Pause Ad', 'Sponsoring', 'Squeeze', 'Display', 'Interactive'];

export const GEOS: { code: GeoCode; label: string; flag: string }[] = [
  { code: 'FR', label: 'France', flag: 'FR' },
  { code: 'DOM', label: 'DOM (La Réunion)', flag: 'RE' },
  { code: 'BE', label: 'Belgique', flag: 'BE' },
  { code: 'CH', label: 'Suisse', flag: 'CH' },
  { code: 'LU', label: 'Luxembourg', flag: 'LU' },
  { code: 'MC', label: 'Monaco', flag: 'MC' },
  { code: 'UK', label: 'Royaume-Uni', flag: 'GB' },
  { code: 'US', label: 'États-Unis', flag: 'US' },
];

const EU: GeoCode[] = ['FR', 'DOM', 'BE', 'CH', 'LU', 'MC'];

export const CONTENTS: Content[] = [
  { id: 'c1', title: 'Koh-Lanta — Ép. 12', type: 'Replay', channel: 'TF1', formats: ['Preroll', 'Midroll', 'Pause Ad'], geo: ['FR', 'DOM', 'MC'], dl: true, premium: false, source: 'Backoffice', image: '/images/koh-lanta.jpg', duration: 5400, synopsis: 'La réunification approche : tensions au camp jaune.' },
  { id: 'c2', title: "Grey's Anatomy S21E04", type: 'Replay', channel: 'TF1', formats: ['Preroll', 'Midroll', 'Postroll'], geo: ['FR', 'DOM'], dl: true, premium: false, source: 'Backoffice', image: '/images/greys.jpg', duration: 2580, synopsis: 'Une urgence bouleverse le service de chirurgie.' },
  { id: 'c3', title: 'Le JT de 20H', type: 'Direct', channel: 'TF1', formats: ['Preroll', 'Squeeze'], geo: EU, dl: false, premium: false, source: 'Backoffice', image: '/images/jt20h.jpg', duration: 2400, synopsis: "L'actualité du jour en direct." },
  { id: 'c4', title: 'Demain nous appartient', type: 'Replay', channel: 'TF1', formats: ['Preroll', 'Sponsoring'], geo: ['FR', 'DOM', 'BE', 'LU', 'MC'], dl: true, premium: false, source: 'Slack #pub-formats', image: '/images/dna.jpg', duration: 1560, synopsis: 'Sète : un secret refait surface au Spoon.' },
  { id: 'c5', title: 'Les Bronzés', type: 'Film', channel: 'TMC', formats: ['Preroll', 'Pause Ad', 'Interactive'], geo: ['FR'], dl: true, premium: false, source: 'Slack #pub-formats', image: '/images/bronzes.jpg', duration: 5400, synopsis: 'Vacances mouvementées au Club.' },
  { id: 'c6', title: 'Quotidien — extrait', type: 'Clip', channel: 'TMC', formats: ['Display'], geo: ['FR', 'DOM', 'BE', 'CH', 'LU', 'MC', 'UK', 'US'], dl: false, premium: false, source: 'Backoffice', image: '/images/quotidien.jpg', duration: 420, synopsis: 'Le meilleur de la semaine.' },
  { id: 'c7', title: 'Star Academy — Prime', type: 'Replay', channel: 'TF1', formats: ['Preroll', 'Midroll', 'Sponsoring', 'Squeeze'], geo: ['FR', 'DOM'], dl: true, premium: false, source: 'Backoffice', image: '/images/star-academy.jpg', duration: 7200, synopsis: 'Les élèves face au jury pour le prime.' },
  { id: 'c8', title: 'The Office — S01', type: 'VOD Premium', channel: 'TF1+', formats: [], geo: ['FR'], dl: true, premium: true, source: 'Backoffice', image: '/images/the-office.jpg', duration: 1320, synopsis: 'La série culte, sans publicité (Premium).' },
  { id: 'c9', title: 'LCI — Le Live', type: 'Direct', channel: 'LCI', formats: ['Preroll', 'Midroll'], geo: EU, dl: false, premium: false, source: 'Backoffice', image: '/images/lci.jpg', duration: 3600, synopsis: "L'info en continu." },
  { id: 'c10', title: 'Ici tout commence', type: 'Replay', channel: 'TF1', formats: ['Preroll', 'Postroll', 'Interactive'], geo: ['FR', 'DOM', 'BE'], dl: true, premium: false, source: 'Slack #pub-formats', image: '/images/ici-tout-commence.jpg', duration: 1500, synopsis: "Concours sous haute tension à l'Institut." },
];

export const SCHEDULED_FORMATS: ScheduledFormat[] = [
  { when: 'Ce soir 21:10', program: 'Koh-Lanta', format: 'Sponsoring', advertiser: 'Maison Lumière', source: 'Slack #pub-formats' },
  { when: 'Ce soir 20:45', program: 'Le JT de 20H', format: 'Squeeze', advertiser: 'Voltéa e-SUV', source: 'Backoffice' },
  { when: 'Lun. 13:55', program: 'Ici tout commence', format: 'Interactive', advertiser: 'Cafés Ortega', source: 'Ping PO' },
  { when: 'Lun. 19:10', program: 'Demain nous appartient', format: 'Pause Ad', advertiser: 'Banque Azur', source: 'Slack #pub-formats' },
];

export const AD_BREAKS: AdBreak[] = [
  { channel: 'TF1', time: '20:42', duration: '3 min 40', spots: 9, kind: 'Coupure pré-JT' },
  { channel: 'TF1', time: '21:05', duration: '5 min 10', spots: 13, kind: 'Coupure prime (Cover+)' },
  { channel: 'TF1', time: '21:58', duration: '4 min 20', spots: 11, kind: 'Écran milieu de programme' },
  { channel: 'LCI', time: '20:30', duration: '2 min 30', spots: 6, kind: 'Coupure info' },
  { channel: 'LCI', time: '21:00', duration: '3 min', spots: 7, kind: 'Coupure info' },
  { channel: 'TMC', time: '21:15', duration: '4 min', spots: 10, kind: 'Coupure prime' },
];

export const ADVERTISERS = ['Voltéa e-SUV', 'Maison Lumière', 'Banque Azur', 'Cafés Ortega', 'Optique Vision+'];

export const INITIAL_ACCOUNTS: TestAccount[] = [
  { id: 'a1', email: 'qa.data01@tf1-test.fr', offer: 'Free', state: 'actif', warm: 100, note: 'Historique + recos prêts' },
  { id: 'a2', email: 'qa.pub01@tf1-test.fr', offer: 'Free', state: 'actif', warm: 100, note: 'Profil pub ciblé (segments Wizads)' },
  { id: 'a3', email: 'qa.premium01@tf1-test.fr', offer: 'Premium', state: 'actif', warm: 72, note: 'Sans pub · StoreKit sandbox' },
  { id: 'a4', email: 'qa.premiumplus01@tf1-test.fr', offer: 'Premium+', state: 'expire', warm: 40, note: 'Abonnement expiré le 27/11' },
  { id: 'a5', email: 'qa.famille01@tf1-test.fr', offer: 'Famille', state: 'actif', warm: 100, note: '4 profils dont 2 enfants' },
  { id: 'a6', email: 'qa.data02@tf1-test.fr', offer: 'Free', state: 'attente_reset', warm: 0, note: 'Historique vide (reset lundi)' },
  { id: 'a7', email: 'qa.premium02@tf1-test.fr', offer: 'Premium', state: 'attente_reset', warm: 0, note: 'En attente du job JDD' },
];

const PUB_SEQ = ['ad_request', 'impression', 'start', 'firstQuartile', 'midpoint', 'thirdQuartile', 'complete', 'pod_complete'];

export const INITIAL_TESTS: TestCase[] = [
  { id: 't1', key: 'TFP-T-301', title: 'Lancement à froid — app_launch & display accueil', domain: 'Data', device: 'iPhone 15 Pro · iOS 17.5', contentId: null, steps: ['Relancer l’app (cold start)', 'Attendre l’accueil', 'Vérifier app_launch puis display home'], expectedEvents: ['app_launch', 'display'], expectedVars: { page_name: 'home', medium_environment: 'preprod', tVersion: '4.62.0-rc3' }, verdict: 'PASS', executedAt: '29/11 15:12', anomaly: null, comment: 'Conforme au plan de marquage v4.62.' },
  { id: 't2', key: 'TFP-T-302', title: 'Preroll replay — séquence VAST & quartiles', domain: 'Pub', device: 'iPhone 15 Pro · iOS 17.5', contentId: 'c1', steps: ['Ouvrir « Koh-Lanta — Ép. 12 »', 'Lancer la lecture', 'Laisser jouer le preroll (2 annonces)', 'Vérifier quartiles + pod_complete'], expectedEvents: PUB_SEQ, expectedVars: { ad_format: 'Preroll', ad_position: 'preroll', content_id: 'c1', creative_id: 'présent', caid: 'présent', consent_tcf: 'présent' }, verdict: 'A_FAIRE', executedAt: null, anomaly: null, comment: '' },
  { id: 't3', key: 'TFP-T-303', title: 'Midroll — coupure à 10:00 & reprise position', domain: 'Pub', device: 'iPhone 15 Pro · iOS 17.5', contentId: 'c7', steps: ['Ouvrir « Star Academy »', 'Aller au midroll', 'Vérifier reprise à 10:00'], expectedEvents: PUB_SEQ, expectedVars: { ad_format: 'Midroll', ad_position: 'midroll' }, verdict: 'PASS', executedAt: '29/11 15:02', anomaly: null, comment: 'Reprise à 10:00 OK.' },
  { id: 't4', key: 'TFP-T-304', title: 'Pause Ad — impression unique & fermeture', domain: 'Pub', device: 'iPhone 13 · iOS 17.6', contentId: 'c1', steps: ['Lancer Koh-Lanta', 'Mettre en pause', 'Reprendre'], expectedEvents: ['impression', 'pause_ad_close'], expectedVars: { ad_format: 'Pause Ad', ad_position: 'pause' }, verdict: 'FAIL', executedAt: '29/11 15:41', anomaly: 'TFP-4821', comment: 'Impression envoyée 2 fois.' },
  { id: 't5', key: 'TFP-T-305', title: 'Consentement refusé — opt-out propagé', domain: 'Data', device: 'Chrome 125 · macOS', contentId: null, steps: ['CMP : Tout refuser', 'Naviguer accueil → programme'], expectedEvents: ['consent_update', 'display'], expectedVars: { consent_status: 'opt-out' }, verdict: 'PASS', executedAt: '29/11 11:48', anomaly: null, comment: '' },
  { id: 't6', key: 'TFP-T-306', title: 'Géoblocage BE — GEO_403 & hit geoblock', domain: 'Data', device: 'Galaxy S24 · Android 14', contentId: 'c2', steps: ['Géoloc BE', 'Ouvrir Grey’s Anatomy', 'Vérifier GEO_403'], expectedEvents: ['geoblock'], expectedVars: { error_code: 'GEO_403', geo_country: 'BE' }, verdict: 'BLOQUE', executedAt: '29/11 14:48', anomaly: null, comment: 'Sortie VPN BE indisponible en preprod.' },
  { id: 't7', key: 'TFP-T-307', title: 'Download-to-go — lecture hors ligne & renvoi hits', domain: 'Data', device: 'Galaxy S24 · Android 14', contentId: 'c4', steps: ['Télécharger DNA', 'Passer hors ligne', 'Lire 2 min', 'Revenir en ligne'], expectedEvents: ['download_complete', 'video_start', 'heartbeat'], expectedVars: { playback_mode: 'offline' }, verdict: 'FAIL', executedAt: '29/11 14:30', anomaly: 'TFP-4830', comment: 'Heartbeats sans tVersion.' },
  { id: 't8', key: 'TFP-T-308', title: 'Paywall sandbox — achat Premium & hit purchase', domain: 'Data', device: 'iPhone 15 Pro · iOS 17.5', contentId: 'c8', steps: ['Ouvrir The Office', 'Paywall → S’abonner (sandbox)', 'Vérifier purchase'], expectedEvents: ['paywall_display', 'purchase'], expectedVars: { store: 'apple_sandbox', currency: 'EUR' }, verdict: 'A_FAIRE', executedAt: null, anomaly: null, comment: '' },
  { id: 't9', key: 'TFP-T-309', title: 'Appairage TV — code 6 caractères', domain: 'Data', device: 'iPhone 15 Pro + Livebox 7', contentId: null, steps: ['Mon compte → Connecter un téléviseur', 'Saisir le code', 'Vérifier tv_pairing_success'], expectedEvents: ['tv_pairing_success'], expectedVars: { page_name: 'tv_pairing' }, verdict: 'A_FAIRE', executedAt: null, anomaly: null, comment: '' },
  { id: 't10', key: 'TFP-T-310', title: 'Clic pub — retour app & app_foreground', domain: 'Pub', device: 'iPhone 15 Pro · iOS 17.5', contentId: 'c7', steps: ['Lancer un preroll', 'Cliquer « En savoir plus »', 'Revenir via ◂ TF1+'], expectedEvents: ['click', 'app_background', 'app_foreground'], expectedVars: { event_source: 'ad_click_return' }, verdict: 'A_FAIRE', executedAt: null, anomaly: null, comment: '' },
];

export const INITIAL_ANOMALIES: Anomaly[] = [
  { key: 'TFP-4821', title: 'Pause Ad : impression envoyée 2 fois à la mise en pause', severity: 'Majeure', status: 'Ouverte', device: 'iPhone 13 · iOS 17.6', build: '4.62.0-rc3 (3142)', testKey: 'TFP-T-304', steps: ['Lancer Koh-Lanta Ép. 12', 'Mettre en pause après le preroll', 'Observer 2 hits impression Pause Ad (même ad_id)'], logs: '[{"event":"impression","ad_format":"Pause Ad","ad_id":"pa_7f3c1"},{"event":"impression","ad_format":"Pause Ad","ad_id":"pa_7f3c1"}]', evidence: [{ kind: 'image', label: 'pause-ad-doublon.png' }, { kind: 'video', label: 'clip-60s-pause.mp4' }, { kind: 'log', label: 'hits-pause.json' }], created: '29/11 15:44', reporter: 'J. Petit', jira: true, slack: true },
  { key: 'TFP-4830', title: 'Download-to-go : heartbeats hors ligne sans tVersion (Android)', severity: 'Critique', status: 'En cours', device: 'Galaxy S24 · Android 14', build: '4.62.0-rc3 (8850)', testKey: 'TFP-T-307', steps: ['Télécharger DNA', 'Mode avion', 'Lire 2 min puis revenir en ligne', 'Les heartbeats renvoyés n’ont pas tVersion'], logs: '{"event":"heartbeat","playback_mode":"offline","tVersion":null}', evidence: [{ kind: 'log', label: 'heartbeat-offline.json' }, { kind: 'image', label: 'dl-to-go.png' }], created: '29/11 14:35', reporter: 'S. Benali', jira: true, slack: false },
  { key: 'TFP-4835', title: 'FreeWheel : hit midpoint sans creative_id', severity: 'Mineure', status: 'Ouverte', device: 'Pixel 8 · Android 15', build: '4.62.0-rc3 (8850)', testKey: 'TFP-T-303', steps: ['Lancer un midroll', 'Observer le hit midpoint'], logs: '{"ad_event":"midpoint","creative_id":null}', evidence: [{ kind: 'log', label: 'midpoint.json' }], created: '29/11 11:05', reporter: 'M. Laurent', jira: true, slack: true },
  { key: 'TFP-4799', title: 'Livebox 7 : lecture DRM Widevine L1 impossible', severity: 'Bloquante', status: 'En cours', device: 'Livebox 7 · Orange OS 7.4', build: '4.62.0-rc3 (9104)', testKey: 'TFP-T-303', steps: ['Lancer un replay', 'Écran noir + erreur DRM_4012'], logs: '{"error":"DRM_4012","keySystem":"com.widevine.alpha"}', evidence: [{ kind: 'image', label: 'livebox-drm.png' }, { kind: 'video', label: 'witbe-run-0629.mp4' }], created: '28/11 16:10', reporter: 'Robot Witbe', jira: true, slack: true },
];

export const KB_ARTICLES: KbArticle[] = [
  { id: 'kb1', title: 'Plan de marquage TagCo v4.62 — clés obligatoires', tags: ['data', 'tagco', 'marquage', 'clés'], body: 'Chaque hit Data doit porter medium_mediumName, medium_application, medium_environment, tVersion, page_name, user_logged, device_os, geo_country et consent_status. Un env différent de preprod déclenche une alerte.' },
  { id: 'kb2', title: 'Formats pub — règles FreeWheel / Wizads', tags: ['pub', 'freewheel', 'wizads', 'vast', 'caid'], body: 'Preroll : 2 annonces max, skip après 5 s dès la 2e. Midroll à 10:00. Chaque hit doit porter caid, ad_id, creative_id et consent_tcf. La décision Wizads précède toujours la requête VAST.' },
  { id: 'kb3', title: 'Reset PRÉPROD du lundi', tags: ['reset', 'preprod', 'jdd', 'comptes'], body: 'Chaque lundi 06:00 la preprod est remise à zéro : historiques et recos vidés. Lancer « Préparer les JDD » (job TARS 06:30) pour rechauffer les comptes.' },
  { id: 'kb4', title: 'Comptes paiement sandbox', tags: ['paiement', 'paywall', 'storekit', 'google play'], body: 'iOS : sandbox.qa@icloud-test.com (StoreKit). Android : qa.payments@gmail-test.com (licence test). Aucun débit réel. « Reset Gratuit » repasse le compte en offre Free.' },
  { id: 'kb5', title: 'Appairage TV — 3 modes', tags: ['tv', 'appairage', 'code'], body: 'Auto (compte courant), compte jetable 24 h, ou parcours manuel dans l’app mobile. Code à 6 caractères A-Z / 2-9.' },
  { id: 'kb6', title: 'Witbe — lancer un scénario et récupérer les captures', tags: ['witbe', 'auto', 'captures', 'tv'], body: '4 box au Witbe Lab Boulogne. Les captures sont conservées 7 jours. Le script généré par le cockpit est compatible Wizguard (XPath).' },
];

export const QA_TEAM = ['M. Laurent', 'S. Benali', 'J. Petit', 'A. Moreau'];
