import {createHash,randomUUID} from 'node:crypto';
import {RegistryError} from './registry.server';
import type {ActionResult} from './actions.server';
type Doc=ActionResult<'document'>;
type Item={id:string;profile:string;doc:Readonly<Doc>;body:string;expires:number};
const stale=()=>new RegistryError(409,'Aperçu absent, remplacé ou périmé.');
export const fingerprint=(s:string)=>createHash('sha256').update(s).digest('hex');
export class PublicationQueue{
 private readonly drafts=new Map<string,Item>();
 prepare(owner:string,profile:string,doc:Doc,body:string){for(const [k,v] of this.drafts)if(v.expires<=Date.now())this.drafts.delete(k);if(!this.drafts.has(owner)&&this.drafts.size>=100)throw new RegistryError(429,'Trop d’aperçus en attente.');if(!body.trim()||body===doc.body)throw new RegistryError(422,'Restitution inchangée.');const p=Object.freeze({id:randomUUID(),profile,doc:Object.freeze({...doc}),body,expires:Date.now()+300000});this.drafts.set(owner,p);return {id:p.id,doc:p.doc,body:p.body};}
 take(owner:string,id:string){const item=this.drafts.get(owner);if(!item||item.id!==id)throw stale();this.drafts.delete(owner);if(item.expires<=Date.now())throw stale();return item;}
 check(item:Item,currentProfile:string,doc:Doc){if(item.profile!==currentProfile||item.doc.key!==doc.key||item.doc.execution!==doc.execution||item.doc.source!==doc.source||item.doc.version!==doc.version||item.doc.body!==doc.body)throw stale();}
}
export const queue=new PublicationQueue();
