import {z} from 'zod';
import {BUILDS,FLEET} from '../mock-fleet';
import {compatible} from '../install-targets';
import {actionName,input,output,ruleSchema,verdictReceiptInput,type Action} from './action-contracts';
import type {RegistryDefinition} from './contracts';
import {binding,boundedJson,profiles,type Profile} from './transport.server';
import {privateDefinition,RegistryError} from './registry.server';
type Context={rule:z.infer<typeof ruleSchema>;definition:RegistryDefinition;profiles:Profile[];fetch:typeof fetch};
export async function resolveAction(op:Action):Promise<Context>{const raw=JSON.parse(process.env.QA_ACTION_BINDINGS??'{}');const rule=ruleSchema.safeParse(raw[op]);if(!rule.success)throw new RegistryError(503,'Opération non configurée sur le serveur.');return {rule:rule.data,definition:await privateDefinition('verified',rule.data.service),profiles:profiles(),fetch};}
export type ActionResult<K extends Action>=z.infer<(typeof output)[K]>;
export async function providerAction<K extends Action>(op:K,body:unknown,ctx:Context):Promise<ActionResult<K>>{
 const {rule,definition:s}=ctx;const parsed=input[op].safeParse(body);if(!parsed.success)throw new RegistryError(400,'Paramètres invalides.');const data=parsed.data;
 if(!actionName.safeParse(op).success||s.id!==rule.service||!s.capabilities.includes(op))throw new RegistryError(403,'Capacité non autorisée.');
 if('device' in data&&!rule.devices?.includes(data.device))throw new RegistryError(403,'Cible non autorisée.');
 if('build' in data){const b=BUILDS.find(b=>b.id===data.build),d=FLEET.find(d=>d.id===data.device);if(!rule.builds?.includes(data.build)||!d||!b||d.status==='hors_ligne'||!compatible(d,b))throw new RegistryError(422,'Build ou cible incompatible.');}
 if('execution' in data&&!rule.documents?.some(t=>t.execution===data.execution&&t.source===data.source&&t.key===data.key))throw new RegistryError(403,'Destination non autorisée.');
 let verdict:z.infer<typeof verdictReceiptInput>|undefined;
 const publication=op==='publish'?input.publish.parse(body):null;
 if(publication?.source==='Xray'&&publication.body.trimStart().startsWith('{')){try{verdict=verdictReceiptInput.parse(JSON.parse(publication.body));if(verdict.testExecIssueKey!==publication.execution||verdict.testIssueKey!==publication.key)throw new Error();}catch{throw new RegistryError(422,'Verdict Xray incompatible avec la destination.');}}
 const wire=verdict?{...data,verdict}:data;
 const {endpoint,headers}=binding(s,ctx.profiles);const signal=AbortSignal.timeout(8000);headers.set('Content-Type','application/json');
 const call=(url:string,method:string,content?:unknown)=>ctx.fetch(url,{method,headers,cache:'no-store',redirect:'error',signal,body:content===undefined?undefined:JSON.stringify(content)});
 try{let raw:unknown;
 if(s.mode==='mcp'&&rule.tool){headers.set('Accept','application/json, text/event-stream');const rpc=(method:string,params:unknown,id?:number)=>call(endpoint,'POST',{jsonrpc:'2.0',method,params,id});const init=await rpc('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'qa-cockpit',version:'1'}},1);if(!init.ok)throw new Error();z.object({id:z.literal(1),result:z.object({protocolVersion:z.literal('2025-03-26'),capabilities:z.object({tools:z.object({})})})}).parse(await boundedJson(init));const session=init.headers.get('Mcp-Session-Id');if(session)headers.set('Mcp-Session-Id',session);headers.set('MCP-Protocol-Version','2025-03-26');const ready=await rpc('notifications/initialized',{});await ready.body?.cancel();if(!ready.ok)throw new Error();const res=await rpc('tools/call',{name:rule.tool,arguments:wire},2);if(!res.ok)throw new Error();const rpcResult=z.object({id:z.literal(2),result:z.object({isError:z.literal(false).optional(),structuredContent:z.unknown().optional(),content:z.array(z.object({type:z.literal('text'),text:z.string()})).optional()})}).parse(await boundedJson(res));raw=rpcResult.result.structuredContent??JSON.parse(rpcResult.result.content?.[0]?.text??'');}
 else if(s.mode==='rest'||s.mode==='webhook'){const read=op!=='publish'&&op!=='install';if(read?!['GET','POST'].includes(s.method):!['POST','PUT','PATCH'].includes(s.method))throw new Error();const url=new URL(endpoint);if(s.method==='GET')Object.entries(data).forEach(([k,v])=>url.searchParams.set(k,String(v)));if('confirmation' in data){headers.set('Idempotency-Key',data.confirmation);headers.set('If-Match','"'+data.version+'"');}const res=await call(url.href,s.method,s.method==='GET'?undefined:wire);if(!res.ok){await res.body?.cancel();throw new Error();}raw=await boundedJson(res);}
 else throw new Error();const result=output[op].parse(raw);if(verdict&&(!('appliedStatus' in result)||result.appliedStatus!==verdict.status))throw new Error();if('device' in data&&(!('device' in result)||result.device!==data.device)||'build' in data&&(!('build' in result)||result.build!==data.build)||'execution' in data&&(!('execution' in result)||result.execution!==data.execution||result.source!==data.source||result.key!==data.key)||'version' in data&&(!('version' in result)||result.version!==data.version+1))throw new Error();return result as ActionResult<K>;
 }catch{throw new RegistryError(502,'Aucune confirmation fournisseur valide (réponse, version ou délai).');}
}
