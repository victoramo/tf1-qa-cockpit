// Couche API simulée — prête à brancher.
// Chaque fonction reproduit la signature d'un vrai service (Xray, Jira, Slack, Firebase, TestFlight, TARS, Witbe…).
// Pour brancher le vrai backend : remplacer `mock()` par `http()` dans la fonction concernée — l'UI ne change pas.
import type { publicDefinition, RegistryDefinition } from './integrations/contracts';
import type { Anomaly, BuildStatus, TestAccount, Verdict } from './qa-types';

export const ENDPOINTS = {
  install: '/api/fleet/:deviceId/install',
  keepAlive: '/api/fleet/:deviceId/keep-alive',
  pipelineMove: '/api/builds/:buildId/status',
  jddPrepare: '/api/tars/jobs/prepare-jdd',
  preprodReset: '/api/preprod/reset',
  tvPair: '/api/accounts/tv-pairing',
  xrayVerdict: '/api/xray/executions/:execution/tests/:testKey',
  jiraIssue: '/api/jira/issues',
  slackMessage: '/api/slack/messages',
  witbeRun: '/api/witbe/scenarios/run',
  reportShare: '/api/reports/po',
  storeSandbox: '/api/payments/sandbox/reset',
} as const;

export interface ApiResult<T> {
  ok: boolean;
  data: T;
  latencyMs: number;
  endpoint: string;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function mock<T>(endpoint: string, data: T, latencyMs = 350): Promise<ApiResult<T>> {
  await wait(latencyMs);
  return { ok: true, data, latencyMs, endpoint };
}

// Exemple d'implémentation réelle (non utilisée dans le prototype).
export async function http<T>(endpoint: string, body?: unknown, method: 'GET' | 'POST' | 'PATCH' = 'POST'): Promise<ApiResult<T>> {
  const started = performance.now();
  const res = await fetch(endpoint, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const data = (await res.json()) as T;
  return { ok: res.ok, data, latencyMs: Math.round(performance.now() - started), endpoint };
}

const fill = (tpl: string, params: Record<string, string>) =>
  Object.entries(params ?? {}).reduce((acc: string, [k, v]: [string, string]) => acc.replace(`:${k}`, encodeURIComponent(v)), tpl);

async function registryRequest<T>(suffix: string, method='GET', payload?:unknown):Promise<T> {
  const res=await fetch('/api/integrations/services'+suffix,{method,cache:'no-store',headers:{'Content-Type':'application/json'},body:payload===undefined?undefined:JSON.stringify(payload)});
  if(!res.ok) throw new Error((await res.json()).error || 'Registre indisponible.');
  return res.status===204?undefined as T:res.json();
}
export const qaApi = {
  registry: {
    list:()=>registryRequest<ReturnType<typeof publicDefinition>[]>(''),
    save:(service:RegistryDefinition,replace:boolean)=>registryRequest(replace?'/'+encodeURIComponent(service.id):'',replace?'PUT':'POST',service),
    remove:(id:string)=>registryRequest('/'+encodeURIComponent(id),'DELETE'),
    health:(id:string)=>registryRequest<{status:'ok';latencyMs:number}>('/'+encodeURIComponent(id)+'/health','POST'),
  },
  fleet: {
    install: (deviceId: string, buildId: string) =>
      mock(fill(ENDPOINTS.install, { deviceId }), { jobId: `inst-${deviceId}-${buildId}`, queued: true }, 250),
    keepAlive: (deviceId: string, enabled: boolean) =>
      mock(fill(ENDPOINTS.keepAlive, { deviceId }), { deviceId, enabled }, 150),
  },
  builds: {
    move: (buildId: string, to: BuildStatus) => mock(fill(ENDPOINTS.pipelineMove, { buildId }), { buildId, status: to }, 180),
  },
  preprod: {
    simulateReset: () => mock(ENDPOINTS.preprodReset, { resetAt: 'lundi 06:00', wiped: ['historiques', 'recommandations', 'favoris'] }, 400),
    prepareJdd: (accounts: TestAccount[]) =>
      mock(ENDPOINTS.jddPrepare, { jobId: `tars-jdd-${accounts?.length ?? 0}`, accounts: (accounts ?? []).map((a: TestAccount) => a.id) }, 300),
  },
  accounts: {
    pairTv: (code: string, mode: string, accountEmail: string) =>
      mock(ENDPOINTS.tvPair, { code, mode, account: accountEmail, expiresIn: mode === 'jetable' ? '24 h' : null }, 600),
    resetSandbox: (accountId: string) => mock(ENDPOINTS.storeSandbox, { accountId, offer: 'Free' }, 300),
  },
  xray: {
    setVerdict: (execution: string, testKey: string, verdict: Verdict, comment: string) =>
      mock(fill(ENDPOINTS.xrayVerdict, { execution, testKey }), { testKey, verdict, comment, syncedWith: 'Xray × Wiztower' }, 500),
  },
  jira: {
    createIssue: (anomaly: Omit<Anomaly, 'key'>, key: string) =>
      mock(ENDPOINTS.jiraIssue, { key, url: `https://jira.tf1.mock/browse/${key}`, title: anomaly?.title ?? '' }, 700),
  },
  slack: {
    post: (channel: string, text: string) => mock(ENDPOINTS.slackMessage, { channel, ts: '1764429300.000200', length: text?.length ?? 0 }, 450),
  },
  witbe: {
    run: (box: string, script: string) => mock(ENDPOINTS.witbeRun, { runId: `wb-${box}`, lines: script?.split('\n')?.length ?? 0 }, 400),
  },
  reports: {
    share: (format: 'md' | 'pdf', recipients: string[]) => mock(ENDPOINTS.reportShare, { format, recipients }, 500),
  },
};

export type QaApi = typeof qaApi;
