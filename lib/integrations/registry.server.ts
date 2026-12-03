// Module Node du Route Handler uniquement. Aucun transport fournisseur ni résolution de secret ici.
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readFile, realpath, rename, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { z } from 'zod';
import { publicDefinition, registryDefinition, type RegistryDefinition } from './contracts';

type Role = 'reader' | 'admin';
type Realm = 'demo' | 'verified';
export type RegistryAuthAdapter = (request: Request) => Promise<Role | null>;
export class RegistryError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

const localDemoAuth: RegistryAuthAdapter = async request => {
  // Filtre d'origine pour la démo locale, PAS une preuve d'identité réseau.
  const host = request.headers.get('host') ?? new URL(request.url).host;
  if (!['development', 'test'].includes(process.env.NODE_ENV ?? '') || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)) return null;
  const role = process.env.QA_DEMO_ROLE ?? 'reader';
  return role === 'reader' || role === 'admin' ? role : null;
};

// Assertion signée du proxy ou ID token destiné au cockpit. Le proxy retire les headers clients.
const signedIdentity: RegistryAuthAdapter = async req => {
  const { QA_AUTH_PUBLIC_KEY: key, QA_AUTH_ISSUER: issuer, QA_AUTH_AUDIENCE: audience } = process.env;
  const token = req.headers.get('x-qa-assertion');
  if (!key || !issuer || !audience || !token || token.length > 10000) return null;
  try { const claims = jwt.verify(token, key.replace(/\\n/g, '\n'), { algorithms:['RS256'], issuer, audience });
    if (typeof claims !== 'object' || !claims.sub || !Number.isFinite(claims.exp)) return null;
    return claims.qa_role === 'reader' || claims.qa_role === 'admin' ? claims.qa_role : null;
  } catch { return null; }
};
// Un futur adaptateur vérifie l'identité AVANT de produire un rôle. Aucun en-tête de rôle client.
type Adapters = Partial<Record<'proxy' | 'oidc', RegistryAuthAdapter>>;
export async function registryAccess(request:Request,verified:Adapters={proxy:signedIdentity,oidc:signedIdentity}):Promise<{realm:Realm;role:Role}> {
  const forbidden = () => new RegistryError(403, 'Accès au registre refusé.');
  const mode = process.env.QA_AUTH_MODE ?? 'demo';
  const url = new URL(request.url);
  const host = request.headers.get('host') ?? url.host;
  const write = request.method !== 'GET' && request.method !== 'HEAD';
  if (write && (request.headers.get('origin') !== `${url.protocol}//${host}` || request.headers.get('sec-fetch-site') === 'cross-site')) throw forbidden();

  const adapter = mode === 'demo' ? localDemoAuth : mode === 'proxy' || mode === 'oidc' ? verified[mode] : undefined;
  const role = await adapter?.(request);
  if ((role !== 'reader' && role !== 'admin') || (write && role !== 'admin')) throw forbidden();
  return {realm:mode === 'demo' ? 'demo' : 'verified',role};
}
export async function authorizeRegistry(req:Request,verified?:Adapters):Promise<Realm>{return (await registryAccess(req,verified)).realm;}

const LIMIT = 100;
const MAX_FILE_BYTES = 1024 * 1024;
const stored = z.strictObject({ version: z.literal(1), services: z.array(registryDefinition).max(LIMIT) })
  .refine(data => new Set(data.services.map(s => s.id)).size === data.services.length);
const missing = (e: unknown) => e instanceof Error && 'code' in e && e.code === 'ENOENT';

async function physicalPath(path: string): Promise<string> {
  try { return await realpath(path); } catch (e) {
    if (!missing(e) || dirname(path) === path) throw e;
    return join(await physicalPath(dirname(path)), basename(path));
  }
}

async function storageFile(realm: Realm) {
  const root = process.env.QA_REGISTRY_DIR ?? join(homedir(), '.tf1-qa-cockpit');
  if (!isAbsolute(root)) throw new Error('Répertoire de registre non absolu.');
  const directory = await physicalPath(resolve(root, realm));
  const rel = relative(await realpath(process.cwd()), directory);
  if (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel)) throw new Error('Registre dans le dépôt interdit.');
  return join(directory, 'services.json');
}

async function readServices(file: string): Promise<RegistryDefinition[]> {
  let info;
  try { info = await lstat(file); } catch (e) { if (missing(e)) return []; throw e; }
  if (!info.isFile() || info.size > MAX_FILE_BYTES) throw new Error('Fichier de registre invalide.');
  return stored.parse(JSON.parse(await readFile(file, 'utf8'))).services;
}

async function save(file: string, services: RegistryDefinition[]) {
  const json = JSON.stringify({ version: 1, services });
  if (Buffer.byteLength(json) > MAX_FILE_BYTES) throw new RegistryError(409, 'Capacité du registre atteinte.');
  await mkdir(dirname(file), { recursive: true, mode: 0o700 });
  const temp = join(dirname(file), randomUUID() + '.tmp');
  const fd = await open(temp, 'wx', 0o600);
  try {
    try { await fd.writeFile(json); await fd.sync(); } finally { await fd.close(); }
    await rename(temp, file);
  } finally { await rm(temp, { force: true }); }
}

// Une seule instance serveur : sérialiser tout le cycle lecture-modification-renommage.
// Les GET ne voient que l'ancienne ou la nouvelle version complète du fichier.
let tail: Promise<void> = Promise.resolve();
function serialize<T>(fn: () => Promise<T>): Promise<T> {
  const task = tail.then(fn);
  tail = task.then(() => {}, () => {});
  return task;
}
const notFound = () => new RegistryError(404, 'Service introuvable.');

export async function privateDefinition(realm: Realm,id:string) {
  const row=(await readServices(await storageFile(realm))).find(s=>s.id===id);
  if(!row) throw notFound();return row;
}
export async function readRegistry(realm: Realm, id?: string) {
  const list = await readServices(await storageFile(realm));
  if (!id) return list.map(publicDefinition);
  const service = list.find(s => s.id === id);
  if (!service) throw notFound();
  return publicDefinition(service);
}

type Change = { kind: 'create' | 'replace'; service: RegistryDefinition } | { kind: 'remove'; id: string };
export function changeRegistry(realm: Realm, change: Change) {
  return serialize(async () => {
    const file = await storageFile(realm);
    const list = await readServices(file);
    const index = list.findIndex(s => s.id === (change.kind === 'remove' ? change.id : change.service.id));
    if (change.kind === 'create') {
      if (index >= 0) throw new RegistryError(409, 'Identifiant déjà utilisé.');
      if (list.length >= LIMIT) throw new RegistryError(409, 'Limite de services atteinte.');
      list.push(change.service);
    } else {
      if (index < 0) throw notFound();
      if (change.kind === 'remove') list.splice(index, 1);
      else list[index] = change.service;
    }
    await save(file, list);
    return change.kind === 'remove' ? null : publicDefinition(change.service);
  });
}
