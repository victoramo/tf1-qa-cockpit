import { expect, test } from '@playwright/test';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import * as routes from '../../app/api/integrations/services/[[...entry]]/route';

const api = '/api/integrations/services';
const origin = 'http://localhost:3000';
const env: Record<string, string | undefined> = process.env;
const vars = ['QA_AUTH_MODE', 'QA_DEMO_ROLE', 'QA_REGISTRY_DIR', 'NODE_ENV'] as const;
let previous: (string | undefined)[], directory: string;
const demo = { id: 'my-service', name: 'Recette', role: 'Distribution', icon: 'build', enabled: true, interval: 60, mode: 'simulated', capabilities: ['builds'] };
const rest = { ...demo, mode: 'rest', endpoint: 'https://ci.example.invalid/releases', method: 'GET', secretRef: 'ci-reader' };

// Every mutating request targets a real route handler with the worker's own directory and role.
// No HTTP write to an already running developer instance or to a provider.
async function call(method: 'GET' | 'POST' | 'PUT' | 'DELETE', id?: string, body?: unknown, headers: Record<string, string> = {}) {
  const req = new Request(origin + api + (id ? '/' + id : ''), {
    method, headers: { origin, 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  return routes[method](req, { params: Promise.resolve({ entry: id ? [id] : [] }) });
}

test.beforeEach(async () => {
  previous = vars.map(key => env[key]);
  directory = await mkdtemp(join(tmpdir(), 'tf1-registry-test-'));
  Object.assign(env, { NODE_ENV: 'test', QA_AUTH_MODE: 'demo', QA_DEMO_ROLE: 'admin', QA_REGISTRY_DIR: directory });
});
test.afterEach(async () => {
  vars.forEach((key, i) => { const value = previous[i]; if (value === undefined) delete env[key]; else env[key] = value; });
  await rm(directory, { recursive: true, force: true });
});

test('la collection est routée par Next sans désactiver la démo', async ({ request }) => {
  const response = await request.get(api);
  // A configured server can legitimately deny an anonymous client; never require an IdP for the UI.
  expect([200, 403]).toContain(response.status());
  expect(response.headers()['cache-control']).toContain('no-store');
  expect((await call('GET')).status).toBe(200);
});

test('CRUD durable : une nouvelle instance relit la définition, sans divulguer ses champs privés', async () => {
  const result = await call('POST', undefined, rest);
  expect(result.status).toBe(201);
  const publicData = { ...demo, mode: 'rest' };
  expect(await result.json()).toEqual(publicData);
  expect((await call('POST', undefined, rest)).status).toBe(409);
  expect(await (await call('GET')).json()).toEqual([publicData]);
  const changed = { ...rest, enabled: false, name: 'Release QA' };
  expect((await call('PUT', rest.id, changed)).status).toBe(200);

  // Independent Node process: no shared modules, store, locks or process memory.
  const code = `const { GET } = require('./app/api/integrations/services/[[...entry]]/route.ts');
    GET(new Request('${origin}${api}/my-service'), { params: Promise.resolve({entry:['my-service']}) })
      .then(async r => { if (!r.ok) throw Error(String(r.status)); process.stdout.write(await r.text()); }).catch(() => process.exit(1));`;
  const fresh = await promisify(execFile)(process.execPath, ['--require', 'tsx/cjs', '-e', code], { env: process.env });
  expect(JSON.parse(fresh.stdout)).toEqual({ ...publicData, enabled: false, name: 'Release QA' });
  expect((await call('DELETE', rest.id)).status).toBe(204);
  expect((await call('GET', rest.id)).status).toBe(404);
  expect((await call('PUT', rest.id, changed)).status).toBe(404);
});

test('le rôle est exclusivement serveur ; origine non autorisée et modes non branchés sont refusés', async () => {
  process.env.QA_DEMO_ROLE = 'reader';
  expect((await call('GET')).status).toBe(200);
  for (const method of ['POST', 'PUT', 'DELETE'] as const) {
    expect((await call(method, method === 'POST' ? undefined : demo.id, method === 'DELETE' ? undefined : demo, { 'x-qa-role': 'admin' })).status).toBe(403);
  }
  process.env.QA_DEMO_ROLE = 'admin';
  expect((await call('POST', undefined, demo, { origin: 'https://other.example.invalid' })).status).toBe(403);
  expect((await call('POST', undefined, demo, { host: 'shared.example.invalid', origin: 'http://shared.example.invalid' })).status).toBe(403);
  for (const mode of ['proxy', 'oidc', 'unrecognised']) {
    process.env.QA_AUTH_MODE = mode;
    expect((await call('GET', undefined, undefined, { 'x-forwarded-user': 'admin' })).status).toBe(403);
  }
  process.env.QA_AUTH_MODE = 'demo';
  expect(await (await call('GET')).json()).toEqual([]);
});

test('quatre protocoles déclaratifs ; aucune commande libre, valeur secrète ni option hors protocole', async () => {
  const configs = [demo, rest, { ...demo, mode: 'mcp', commandRef: 'qa-inspector', capabilities: ['tools.list'] },
    { ...demo, mode: 'mcp', endpoint: 'http://127.0.0.1:20100/mcp' }, { ...demo, mode: 'webhook', endpoint: rest.endpoint, method: 'POST' }];
  const successes = await Promise.all(configs.map((config, i) => call('POST', undefined, { ...config, id: 'service-' + i })));
  expect(successes.map(r => r.status)).toEqual(configs.map(() => 201));
  const list = await (await call('GET')).json();
  expect(list).toHaveLength(configs.length);
  expect(JSON.stringify(list)).not.toMatch(/endpoint|commandRef|qa-inspector|secretRef|ci-reader/);
  for (const invalid of [{ ...demo, endpoint: rest.endpoint }, { ...rest, apiKey: 'private-sentinel' }, { ...rest, endpoint: rest.endpoint + '?token=private-sentinel' },
    { ...rest, method: 'UNKNOWN' }, { ...demo, mode: 'mcp', commandRef: 'not a profile' }, { ...demo, mode: 'mcp', endpoint: rest.endpoint, commandRef: 'both' },
    { ...demo, mode: 'webhook' }, { ...demo, mode: 'other' }]) {
    const response = await call('POST', undefined, invalid);
    expect(response.status).toBe(400);
    expect(await response.text()).not.toContain('private-sentinel');
  }
});

test('ni démo ouverte en production ni stockage dans le dépôt ; erreurs de saisie sans écriture', async () => {
  env.NODE_ENV = 'production';
  expect((await call('POST', undefined, demo)).status).toBe(403);
  env.NODE_ENV = 'test';
  env.QA_REGISTRY_DIR = process.cwd();
  expect((await call('GET')).status).toBe(503);
  env.QA_REGISTRY_DIR = directory;
  expect((await call('POST', undefined, demo, { 'content-type': 'text/plain' })).status).toBe(415);
  expect((await call('POST', undefined, { ...demo, name: 'a'.repeat(18000) })).status).toBe(413);
  expect((await call('PUT', 'other', demo)).status).toBe(400);
  expect(await (await call('GET')).json()).toEqual([]);
});

test('les écritures concurrentes ne se perdent pas ; un fichier corrompu ne redevient jamais un registre vide', async () => {
  const responses = await Promise.all([call('POST', undefined, demo), call('POST', undefined, demo)]);
  expect(responses.map(r => r.status).sort()).toEqual([201, 409]);
  const path = join(directory, 'demo', 'services.json');
  await writeFile(path, '{damaged');
  expect((await call('GET')).status).toBe(503);
  expect((await call('POST', undefined, rest)).status).toBe(503);
  expect(await readFile(path, 'utf8')).toBe('{damaged');
});
