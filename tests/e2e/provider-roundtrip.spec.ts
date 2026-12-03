import { expect, test } from '@playwright/test';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import jwt from 'jsonwebtoken';
import { POST as outbox } from '../../app/api/integrations/outbox/route';
import { changeRegistry } from '../../lib/integrations/registry.server';

// An actual HTTP round trip, exclusively on loopback; no corporate identity or provider is used.
test('identité de test signée → aperçu → fournisseur local → reçu unique', async () => {
  const target = { execution: 'TFP-EX-1204', source: 'Confluence' as const, key: 'RECETTE-2' };
  let version = 1, content = 'Avant', writes = 0;
  const server = createServer(async (req, res) => {
    res.setHeader('content-type', 'application/json');
    if (req.method === 'GET') return void res.end(JSON.stringify({ ...target, title: 'Recette', body: content, version }));
    if (req.headers['if-match'] !== `"${version}"` || !req.headers['idempotency-key']) { res.writeHead(409).end(); return; }
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(chunk);
    content = JSON.parse(Buffer.concat(chunks).toString()).body; writes++; version++;
    res.end(JSON.stringify({ ...target, version, status: 'published' }));
  });
  const environment: Record<string,string|undefined> = process.env;
  const directory = await mkdtemp(join(tmpdir(), 'tf1qa-roundtrip-'));
  const previous = { ...environment };
  const keys = ['QA_AUTH_MODE','QA_AUTH_ISSUER','QA_AUTH_AUDIENCE','QA_AUTH_PUBLIC_KEY','QA_REGISTRY_DIR','QA_PROVIDER_PROFILES','QA_ACTION_BINDINGS'];
  try {
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address(); if (!addr || typeof addr === 'string') throw new Error('No local port');
    const endpoint = `http://127.0.0.1:${addr.port}/documents`;
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const identity = jwt.sign({ qa_role: 'admin' }, privateKey, { algorithm: 'RS256', subject: 'reviewer', issuer: 'fixture', audience: 'cockpit-test', expiresIn: '60s' });
    const ids = ['local-read','local-write'];
    Object.assign(environment, {
      QA_AUTH_MODE: 'proxy', QA_AUTH_ISSUER: 'fixture', QA_AUTH_AUDIENCE: 'cockpit-test', QA_AUTH_PUBLIC_KEY: publicKey.export({ type: 'spki', format: 'pem' }).toString(), QA_REGISTRY_DIR: directory,
      QA_PROVIDER_PROFILES: JSON.stringify(ids.map(id => ({ id, mode: 'rest', endpoint }))),
      QA_ACTION_BINDINGS: JSON.stringify({ document: { service: ids[0], documents: [target] }, publish: { service: ids[1], documents: [target] } }),
    });
    for (const [i,id] of ids.entries()) await changeRegistry('verified', { kind:'create', service: { id, name:id, role:'QA', mode:'rest', method:i?'POST':'GET', icon:'service', endpoint, interval:60, enabled:true, capabilities:[i?'publish':'document'] } });
    const call = (data: unknown) => outbox(new Request('http://localhost:3000/api/integrations/outbox', { method:'POST', headers:{ origin:'http://localhost:3000', 'x-qa-assertion':identity, 'content-type':'application/json' }, body:JSON.stringify(data) }));
    const preview = await call({ kind:'prepare', ...target, version, body:'Après' });
    expect(preview.status).toBe(200); const { id, doc } = await preview.json();
    expect(doc.body).toBe('Avant'); expect(writes).toBe(0);
    const receipt = await call({ kind:'confirm', id }); expect(receipt.status).toBe(200);
    expect(await receipt.json()).toEqual({ ...target, status:'published', version:2 });
    expect((await call({ kind:'confirm', id })).status).toBe(409); expect(writes).toBe(1); expect(content).toBe('Après');
  } finally {
    for (const key of keys) { if (previous[key] === undefined) delete environment[key]; else environment[key] = previous[key]; }
    await new Promise<void>(resolve => server.close(() => resolve()));
    await rm(directory, { recursive:true, force:true });
  }
});
