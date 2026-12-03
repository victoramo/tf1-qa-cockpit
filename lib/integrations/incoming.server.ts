import {createHmac,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import {RegistryError,privateDefinition} from './registry.server';
import {serviceId} from './contracts';
const source=z.enum(['Builds','Slack','Runs','Teams']);type Source=z.infer<typeof source>;
const event=z.strictObject({id:z.string().uuid(),kind:z.enum(['ready','failed','updated','scheduled'])});
const titles={ready:'Disponible',failed:'Échec signalé',updated:'Mise à jour',scheduled:'Planifié'};
type Notice={id:string;source:Source;title:string;detail:string;origin:'Connecté'};
// Boîte bornée mono-instance, commune aux deux routes. Pas de conservation des messages bruts.
const local=globalThis as typeof globalThis&{tf1qaIncoming?:Notice[]};const inbox=local.tf1qaIncoming??=[];
export const listEvents=()=>inbox.slice();
export function acceptIncoming(service:string,from:Source,key:string,stamp:string,sig:string,body:string){
 if(key.length<32||!/^\d{10}$/.test(stamp)||Math.abs(Date.now()/1000-Number(stamp))>300||!/^([a-f0-9]{64})$/.test(sig)||!timingSafeEqual(createHmac('sha256',key).update(stamp+'.'+body).digest(),Buffer.from(sig,'hex')))throw new RegistryError(403,'Signature invalide.');
 let e:z.infer<typeof event>;try{e=event.parse(JSON.parse(body));}catch{throw new RegistryError(400,'Événement invalide.');}const id=service+':'+e.id;if(inbox.some(n=>n.id===id))return;inbox.unshift({id,source:from,title:from+' · '+titles[e.kind],detail:'Notification authentifiée · '+service,origin:'Connecté'});if(inbox.length>80)inbox.pop();
}
export async function receive(req:Request,id:string){if(!['proxy','oidc'].includes(process.env.QA_AUTH_MODE??'')||!serviceId.safeParse(id).success)throw new RegistryError(403,'Webhook non activé.');const rules=z.record(serviceId,z.strictObject({source,secretRef:serviceId})).parse(JSON.parse(process.env.QA_INCOMING_BINDINGS??'{}'));const rule=Object.hasOwnProperty.call(rules,id)?rules[id]:undefined;if(!rule)throw new RegistryError(403,'Webhook non autorisé.');const s=await privateDefinition('verified',id);if(s.mode!=='webhook'||!s.enabled||s.secretRef!==rule.secretRef||!s.capabilities.includes('events'))throw new RegistryError(403,'Webhook non autorisé.');
 const key=process.env['QA_SECRET_'+rule.secretRef.toUpperCase().replace(/-/g,'_')];if(!key)throw new RegistryError(503,'Signature non configurée.');const reader=req.body?.getReader();if(!reader)throw new RegistryError(400,'Corps requis.');const parts:Uint8Array[]=[];let size=0;try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>2048){await reader.cancel();throw new RegistryError(413,'Événement trop volumineux.');}parts.push(value);}}finally{reader.releaseLock();}acceptIncoming(id,rule.source,key,req.headers.get('x-qa-time')??'',req.headers.get('x-qa-signature')??'',new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts)));}
