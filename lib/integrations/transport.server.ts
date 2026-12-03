import { z } from 'zod';
import { serviceId, type RegistryDefinition } from './contracts';
import { RegistryError } from './registry.server';

const profile = z.strictObject({ id:serviceId, mode:z.enum(['rest','mcp','webhook']), endpoint:z.string().url(), secretRef:serviceId.optional() });
export type Profile = z.infer<typeof profile>;
export function profiles(): Profile[] { return z.array(profile).max(100).parse(JSON.parse(process.env.QA_PROVIDER_PROFILES ?? '[]')); }
export async function boundedJson(response: Response, max=65536): Promise<unknown> {
  const r=response.body?.getReader(); if (!r) throw new RegistryError(502,'Réponse fournisseur vide.');
  const chunks: Uint8Array[]=[]; let n=0;
  try { for (;;) { const {value,done}=await r.read(); if(done) break; n+=value.byteLength; if(n>max){await r.cancel();throw new Error();}chunks.push(value); }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch { throw new RegistryError(502,'Réponse fournisseur invalide ou trop volumineuse.'); } finally { r.releaseLock(); }
}
export function binding(s:RegistryDefinition, list=profiles()) {
  if(!s.enabled || !('endpoint' in s) || !s.endpoint) throw new RegistryError(422,'Aucun transport HTTP actif pour ce service.');
  const p=list.find(p=>p.id===s.id && p.mode===s.mode && p.endpoint===s.endpoint && p.secretRef===s.secretRef);
  if(!p) throw new RegistryError(403,'Profil serveur non autorisé.');
  const headers=new Headers({accept:'application/json'});
  if(p.secretRef){const token=process.env['QA_SECRET_'+p.secretRef.toUpperCase().replace(/-/g,'_')]; if(!token) throw new RegistryError(503,'Secret non configuré.'); headers.set('authorization','Bearer '+token);}
  return {endpoint:p.endpoint,headers};
}
export async function probeService(s:RegistryDefinition,list=profiles(),transport:typeof fetch=fetch) {
  const {endpoint,headers}=binding(s,list);
  if(!s.capabilities.includes('health') || s.mode==='webhook') throw new RegistryError(422,'Ce profil ne fournit pas de sonde active.');
  const mcp=s.mode==='mcp'; if(mcp){headers.set('content-type','application/json');headers.set('accept','application/json, text/event-stream');}
  const start=Date.now();
  try {
    const res=await transport(endpoint,{method:mcp?'POST':'HEAD',headers, redirect:'error',cache:'no-store',signal:AbortSignal.timeout(5000),body:mcp?JSON.stringify({jsonrpc:'2.0',id:1,method:'initialize',params:{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'qa-cockpit',version:'1'}}}):undefined});
    if(!res.ok){await res.body?.cancel();throw new Error();}
    if(mcp) z.object({jsonrpc:z.literal('2.0'),id:z.literal(1),result:z.object({protocolVersion:z.string(),capabilities:z.object({})})}).parse(await boundedJson(res));
    return {status:'ok', latencyMs:Date.now()-start, checkedAt:Date.now()};
  } catch {throw new RegistryError(502,'Contrôle fournisseur en échec (réponse, disponibilité ou délai).');}
}
