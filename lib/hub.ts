import {z} from 'zod';
import {CAMPAIGNS} from './releases';
import type {GetFn,SetFn} from './store-types';
export const documentInput=z.strictObject({source:z.enum(['Jira','Confluence','Xray']),key:z.string().regex(/^[A-Z0-9][A-Z0-9_-]{0,63}$/),title:z.string().trim().min(1).max(140),body:z.string().trim().min(1).max(12000),testKey:z.string().regex(/^[A-Z0-9-]{1,48}$/).optional()});
export type HubDoc=z.infer<typeof documentInput>&{execution:string;version:number};export type Publication=Readonly<{doc:HubDoc;body:string;session:string;active:string}>;
export interface HubSlice{hubDocs:HubDoc[];hubPreview:Publication|null;importDocument(execution:string,json:string):HubDoc;preparePublication(doc:HubDoc,body:string):Publication;confirmPublication(p:Publication):void;cancelPublication():void}
export const sameDoc=(a:HubDoc,b:HubDoc)=>a.source===b.source&&a.key===b.key&&a.execution===b.execution;
const seed:HubDoc[]=Object.values(CAMPAIGNS).flatMap((c,i)=>[
 {source:'Confluence',key:'RECETTE-'+(i+1),title:'Compte rendu · '+c.name,body:'Recette en cours. Verdict à confirmer après vérification des preuves.'},
 {source:'Jira',key:i?'TFP-4884':'TFP-4861',title:i?'Corréler les hits du preroll':'Qualifier la reprise de lecture',body:'Critère : rattacher chaque hit au test et à la session active.'},
 {source:'Xray',key:i?'TFP-T-421':'TFP-T-302',title:'Fiche de test · '+c.execution,body:'Contrôler les événements attendus dans le Fil & Validation.'},
].map(d=>({...documentInput.parse(d),execution:c.execution,version:1})));
export function createHubSlice(set:SetFn,get:GetFn):HubSlice{return {hubDocs:seed,hubPreview:null,
 importDocument:(execution,json)=>{if(!Object.prototype.hasOwnProperty.call(CAMPAIGNS,execution)||json.length>16384)throw new Error('Import invalide.');
 let value;try{value=documentInput.parse(JSON.parse(json));}catch{throw new Error('Document invalide : source, key, title et body sont requis.');}
 const doc={...value,execution,version:1};if(get().hubDocs.some(d=>sameDoc(d,doc)))throw new Error('Ce document existe déjà dans cette campagne.');if(get().hubDocs.length>=100)throw new Error('Registre plein.');set({hubDocs:[...get().hubDocs,doc],hubPreview:null});return doc;},
 preparePublication:(doc,content)=>{const body=content.trim();if(!get().hubDocs.includes(doc)||!body||body===doc.body||body.length>12000)throw new Error('Contenu inchangé, trop long ou version périmée.');const p=Object.freeze({doc,body,session:get().session,active:get().activeExecution});set({hubPreview:p});return p;},
 confirmPublication:p=>{const s=get();if(!p||p!==s.hubPreview||p.session!==s.session||p.active!==s.activeExecution||!s.hubDocs.includes(p.doc))throw new Error('Aperçu périmé.');set({hubDocs:s.hubDocs.map(d=>d===p.doc?{...d,body:p.body,version:d.version+1}:d),hubPreview:null});},cancelPublication:()=>set({hubPreview:null})};}
