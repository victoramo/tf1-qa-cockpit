import {z} from 'zod';
import {authorizeRegistry,RegistryError} from '@/lib/integrations/registry.server';
import {target,documentBody} from '@/lib/integrations/action-contracts';
import {providerAction,resolveAction} from '@/lib/integrations/actions.server';
import {binding,boundedJson} from '@/lib/integrations/transport.server';
import {queue,fingerprint} from '@/lib/integrations/outbox.server';
const input=z.discriminatedUnion('kind',[target.extend({kind:z.literal('prepare'),version:documentBody.shape.version,body:documentBody.shape.body}),z.strictObject({kind:z.literal('confirm'),id:z.string().uuid()}),z.strictObject({kind:z.literal('cancel'),id:z.string().uuid()})]);
const headers={'Cache-Control':'private, no-store'};
async function routes(t:z.infer<typeof target>){const [read,write]=await Promise.all([resolveAction('document'),resolveAction('publish')]);for(const ctx of [read,write]){binding(ctx.definition,ctx.profiles);if(!ctx.rule.documents?.some(d=>d.execution===t.execution&&d.source===t.source&&d.key===t.key))throw new RegistryError(403,'Destination non autorisée.');}const profile=fingerprint(JSON.stringify([read.rule,read.definition,write.rule,write.definition]));return {read,write,profile};}
export async function POST(req:Request){try{if(await authorizeRegistry(req)!=='verified')throw new RegistryError(403,'Publication fournisseur interdite en démo.');const owner=fingerprint(req.headers.get('x-qa-assertion')!);const parsed=input.safeParse(await boundedJson(new Response(req.body),65536));if(!parsed.success)throw new RegistryError(400,'Demande de publication invalide.');const p=parsed.data;
 if(p.kind==='prepare'){const t={source:p.source,key:p.key,execution:p.execution};const ctx=await routes(t);const doc=await providerAction('document',t,ctx.read);if(doc.version!==p.version)throw new RegistryError(409,'Version modifiée : relire la destination.');return Response.json(queue.prepare(owner,ctx.profile,doc,p.body),{headers});}
 const item=queue.take(owner,p.id);if(p.kind==='cancel')return new Response(null,{status:204,headers});const {execution,key,source,version}=item.doc,t={execution,key,source};const ctx=await routes(t);queue.check(item,ctx.profile,await providerAction('document',t,ctx.read));const receipt=await providerAction('publish',{...t,version,body:item.body,confirmation:item.id},ctx.write);return Response.json(receipt,{headers});
 }catch(e){return Response.json({error:e instanceof RegistryError?e.message:'Publication indisponible.'},{status:e instanceof RegistryError?e.status:503,headers});}}
