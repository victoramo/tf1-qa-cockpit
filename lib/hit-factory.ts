// Fabrique de hits Data / Pub (nos hits TagCo + bruit tiers) et audit automatique.
import type {
  Consent, Env, FleetDevice, GeoCode, Hit, HitKind, HitStatus, HitTrack, HitValue, Network, Orientation, TestAccount,
} from './qa-types';

export const REQUIRED_KEYS: Record<HitKind, string[]> = {
  data: ['medium_mediumName', 'medium_application', 'medium_environment', 'tVersion', 'page_name', 'user_logged', 'ext_syndication', 'device_os', 'geo_country'],
  pub: ['ad_event', 'ad_format', 'ad_position', 'ad_id', 'creative_id', 'content_id', 'consent_tcf'],
};

export const ALLOWLIST = [
  'collect-preprod.tf1.mock', 'ads-preprod.tf1.mock', 'collect.tf1.mock', 'ads.tf1.mock', 'mediainfo-preprod.tf1.mock',
  'logs1412.xiti.mock', 'tf1.estat.mock', '7cee0.v.fwmrm.mock', 'decision.wizads.mock',
  'firebaselogging.googleapis.mock', 'browser-intake-datadoghq.mock', 'bpk-tf1.broadpeak.mock',
];

// PRNG déterministe : mêmes valeurs côté serveur et client (pas de Math.random au rendu).
let seed = 20261129;
export function rand(): number {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
export function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}
export function hex(len: number): string {
  let out = '';
  for (let i = 0; i < len; i++) out += Math.floor(rand() * 16).toString(16);
  return out;
}

export interface HitContext {
  env: Env;
  device: FleetDevice;
  version: string;
  account: TestAccount | null;
  network: Network;
  geo: GeoCode;
  consent: Consent;
  orientation: Orientation;
  session: string;
  channel: string;
  pageName: string;
  contentId: string | null;
}

export interface HitMeta {
  id: number;
  time: string;
  actionId: number;
  source?: Hit['source'];
}

export interface OurHitSpec {
  kind: HitKind;
  event: string;
  vars?: Record<string, HitValue>;
  drop?: string[];
  track?: HitTrack;
}

export type VendorKey = 'at' | 'mediametrie' | 'freewheel' | 'wizads' | 'firebase' | 'datadog' | 'broadpeak' | 'playback403';

const appName = (d: FleetDevice): string => {
  if (d.platform === 'web') return 'tf1plus_web';
  if (d.platform === 'tv') return `tf1plus_tv_${d.buildTarget.toLowerCase().replace(/\s+/g, '')}`;
  return d.os === 'Android' ? 'tf1plus_android' : 'tf1plus_ios';
};

const consentStatus = (c: Consent): string => (c === 'accept' ? 'opt-in' : c === 'refuse' ? 'opt-out' : 'unknown');
const tcf = (c: Consent): string | null => (c === 'accept' ? 'CQFz8sAQFz8sAAGABCFRBGFsAP_gAEPgAAqIJ' : c === 'refuse' ? 'CQFz8sAQFz8sAAGABCFRBGFgAAAAAAAAAAqI' : null);

export function basePayload(ctx: HitContext): Record<string, HitValue> {
  const d = ctx.device;
  return {
    medium_mediumName: 'mytf1',
    medium_application: appName(d),
    medium_environment: ctx.env === 'PREPROD' ? 'preprod' : 'prod',
    tVersion: ctx.version,
    build_number: d.installedBuild ? d.installedBuild.replace('4.62.0-', '') : null,
    ext_syndication: d.platform === 'web' ? 'web' : d.platform === 'tv' ? 'iptv' : 'app',
    device_os: d.os,
    device_os_version: d.osVersion,
    device_model: d.short,
    device_orientation: ctx.orientation,
    network_type: ctx.network,
    geo_country: ctx.geo,
    page_name: ctx.pageName,
    user_logged: ctx.account ? 1 : 0,
    user_id: ctx.account ? `u_${ctx.account.id}_${ctx.account.email.split('@')[0]?.replace(/\./g, '') ?? ''}` : null,
    user_offer: ctx.account?.offer ?? 'anonyme',
    consent_status: consentStatus(ctx.consent),
    session_id: ctx.session,
  };
}

export function auditMissing(kind: HitKind, payload: Record<string, HitValue>): string[] {
  return (REQUIRED_KEYS[kind] ?? []).filter((k: string) => payload?.[k] === undefined || payload?.[k] === null || payload?.[k] === '');
}

function toQuery(p: Record<string, HitValue>, limit = 8): string {
  return Object.entries(p ?? {})
    .slice(0, limit)
    .map(([k, v]: [string, HitValue]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v ?? ''))}`)
    .join('&');
}

export function buildOurHit(ctx: HitContext, spec: OurHitSpec, meta: HitMeta, status: HitStatus): Hit {
  const isPub = spec.kind === 'pub';
  const env = ctx.env === 'PREPROD' ? '-preprod' : '';
  let payload: Record<string, HitValue>;
  if (isPub) {
    payload = {
      ad_event: spec.event,
      ad_format: null,
      ad_position: null,
      ad_id: null,
      creative_id: null,
      caid: null,
      content_id: ctx.contentId,
      consent_tcf: tcf(ctx.consent),
      ad_personalized: ctx.consent === 'accept',
      medium_environment: ctx.env === 'PREPROD' ? 'preprod' : 'prod',
      tVersion: ctx.version,
      device_os: ctx.device.os,
      session_id: ctx.session,
      ...(spec.vars ?? {}),
    };
  } else {
    payload = { event: spec.event, ...basePayload(ctx), ...(spec.vars ?? {}) };
  }
  for (const k of spec.drop ?? []) payload[k] = null;
  const host = isPub ? `ads${env}.tf1.mock` : `collect${env}.tf1.mock`;
  const path = isPub ? `/vast/v4/${spec.event}` : `/tagco/v1/${spec.event}`;
  const method: Hit['method'] = isPub ? 'GET' : 'POST';
  const url = `https://${host}${path}${method === 'GET' ? `?${toQuery(payload)}` : ''}`;
  const track: HitTrack = spec.track ?? (isPub ? 'Pub' : spec.event.startsWith('app_') ? 'App' : 'TagCo');
  return {
    id: meta.id,
    time: meta.time,
    kind: spec.kind,
    track,
    event: spec.event,
    name: isPub ? `Pub · ${spec.event}` : `TagCo · ${spec.event}`,
    vendor: isPub ? 'TF1 Ads (VAST)' : 'TF1 TagCo',
    ours: true,
    host,
    method,
    url,
    status,
    payload,
    missing: track === 'Réseau' ? [] : auditMissing(spec.kind, payload),
    envWarn: payload.medium_environment !== 'preprod',
    channel: ctx.channel,
    session: ctx.session,
    device: ctx.device.short,
    actionId: meta.actionId,
    source: meta.source ?? 'cockpit',
  };
}

interface VendorDef {
  vendor: string;
  host: string;
  path: string;
  method: Hit['method'];
  kind: HitKind;
  track: HitTrack;
  ours: boolean;
  status: HitStatus;
  payload: (ctx: HitContext, event: string) => Record<string, HitValue>;
}

const VENDORS: Record<VendorKey, VendorDef> = {
  at: { vendor: 'AT Internet (Piano Analytics)', host: 'logs1412.xiti.mock', path: '/hit.xiti', method: 'GET', kind: 'data', track: 'Mesure', ours: false, status: 200,
    payload: (c: HitContext, e: string) => ({ s: '583412', p: c.pageName, x1: e, idclient: `at-${hex(10)}`, vtag: '5.29.4', ptag: 'js', ref: 'tf1plus' }) },
  mediametrie: { vendor: 'Piano / Médiamétrie eStat', host: 'tf1.estat.mock', path: '/m/web/5402', method: 'GET', kind: 'data', track: 'Mesure', ours: false, status: 204,
    payload: (c: HitContext, e: string) => ({ serial: '235040002', ml_name: c.channel, ml_genre: 'replay', msCmd: e, mediaChannel: c.channel, msPos: 0, msStreamType: c.channel === 'LCI' || c.pageName === 'live' ? 'live' : 'vod' }) },
  freewheel: { vendor: 'FreeWheel VAST', host: '7cee0.v.fwmrm.mock', path: '/ad/g/1', method: 'GET', kind: 'pub', track: 'Pub', ours: false, status: 200,
    payload: (c: HitContext, e: string) => ({ nw: '511200', prof: 'tf1_vast4_preprod', csid: `tf1plus_${c.device.platform}`, caid: c.contentId ? `TF1_${c.contentId.toUpperCase()}` : null, resp: 'vast4', cbfn: e, _fw_gdpr_consent: tcf(c.consent) }) },
  wizads: { vendor: 'Wizads', host: 'decision.wizads.mock', path: '/v3/decision', method: 'POST', kind: 'pub', track: 'Pub', ours: false, status: 200,
    payload: (c: HitContext, e: string) => ({ decision_id: `wz-${hex(8)}`, segments: c.consent === 'accept' ? 'auto,sport,cs+' : 'contextuel', placement: e, content_id: c.contentId, ttl_ms: 1800 }) },
  firebase: { vendor: 'Firebase Analytics', host: 'firebaselogging.googleapis.mock', path: '/v0cc/log/batch', method: 'POST', kind: 'data', track: 'Tiers', ours: false, status: 200,
    payload: (c: HitContext, e: string) => ({ app_instance_id: hex(16), event_name: e, platform: c.device.os, sdk: '11.4.0' }) },
  datadog: { vendor: 'Datadog RUM', host: 'browser-intake-datadoghq.mock', path: '/api/v2/rum', method: 'POST', kind: 'data', track: 'Réseau', ours: false, status: 200,
    payload: (c: HitContext, e: string) => ({ correlationId: `dd-${hex(12)}`, service: 'tf1plus-player', env: c.env.toLowerCase(), view: c.pageName, action: e }) },
  broadpeak: { vendor: 'Broadpeak CDN', host: 'bpk-tf1.broadpeak.mock', path: '/manifest.mpd', method: 'GET', kind: 'data', track: 'Réseau', ours: false, status: 200,
    payload: (c: HitContext) => ({ bpkio_sessionid: `bpk-${hex(10)}`, content: c.contentId, ssai: c.pageName === 'live' ? 'on' : 'off', cdn: 'bpk-par-02' }) },
  playback403: { vendor: 'TF1 Playback API', host: 'mediainfo-preprod.tf1.mock', path: '/mediainfocombo', method: 'GET', kind: 'data', track: 'Réseau', ours: true, status: 403,
    payload: (c: HitContext) => ({ content_id: c.contentId, geo_country: c.geo, error_code: 'GEO_403', delivery: 'dash' }) },
};

export function buildVendorHit(key: VendorKey, ctx: HitContext, event: string, meta: HitMeta, offline: boolean): Hit {
  const v = VENDORS[key];
  const payload = v.payload(ctx, event);
  const status: HitStatus = offline ? 'queued' : v.status;
  return {
    id: meta.id,
    time: meta.time,
    kind: v.kind,
    track: v.track,
    event,
    name: `${v.vendor.split(' (')[0]} · ${event}`,
    vendor: v.vendor,
    ours: v.ours,
    host: v.host,
    method: v.method,
    url: `https://${v.host}${v.path}${v.method === 'GET' ? `?${toQuery(payload)}` : ''}`,
    status,
    payload,
    missing: [],
    envWarn: false,
    channel: ctx.channel,
    session: ctx.session,
    device: ctx.device.short,
    actionId: meta.actionId,
    source: meta.source ?? 'cockpit',
  };
}

export function hitHeaders(hit: Hit | null): Record<string, string> {
  if (!hit) return {};
  return {
    Host: hit.host,
    'User-Agent': hit.device?.includes('iPhone') ? 'TF1Plus/4.62.0 (iPhone; iOS 17.5) CFNetwork/1494' : `TF1Plus/4.62.0 (${hit.device ?? 'device'})`,
    'Content-Type': hit.method === 'POST' ? 'application/json' : 'text/plain',
    'X-TF1-Session': hit.session ?? '',
    'X-QA-Capture': 'tf1-qa-cockpit',
  };
}

export function toCurl(hit: Hit | null): string {
  if (!hit) return '';
  const headers = Object.entries(hitHeaders(hit))
    .filter(([k]: [string, string]) => k !== 'Host')
    .map(([k, v]: [string, string]) => `  -H '${k}: ${v}'`)
    .join(' \\\n');
  const body = hit.method === 'POST' ? ` \\\n  --data-raw '${JSON.stringify(hit.payload ?? {})}'` : '';
  return `curl -X ${hit.method} '${hit.url}' \\\n${headers}${body}`;
}

export function isAllowed(host: string): boolean {
  return ALLOWLIST.includes(host ?? '');
}
