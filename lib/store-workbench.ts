import {createHubSlice,type HubSlice} from './hub';
import { DEMO_AUDIENCE, audienceSchema, type Audience } from './audience';
import {z} from 'zod';
import type {SetFn,GetFn} from './store-types';
const section=z.enum(['campagne','pipeline','flotte','ecosysteme']);export type Section=z.infer<typeof section>;
export const source=z.enum(['Builds','Slack','Runs','Teams']);export type Source=z.infer<typeof source>;
export const notice=z.object({id:z.string().min(1).max(100),source,title:z.string().min(1).max(120),detail:z.string().max(300),origin:z.enum(['Démo','Connecté']),read:z.boolean()});
const prefs=z.object({folded:z.array(section).max(4),muted:z.array(source).max(4),deadline:z.boolean(),inbox:z.array(notice).max(80)});
type Prefs=z.infer<typeof prefs>;type Notice=z.infer<typeof notice>;
export interface WorkbenchSlice extends Prefs, HubSlice {audience:Audience;audienceOrigin:string;setAudience(rows:Audience,origin:string):void;toggleSection(id:Section):void;toggleSource(s:Source):void;setDeadline(on:boolean):void;notify(n:Omit<Notice,'read'>):void;markRead(id?:string):void;restoreWorkbench():void}
const key='tf1qa.workbench.v1';const toggle=<T,>(values:T[],v:T)=>values.includes(v)?values.filter(x=>x!==v):[...values,v];
const initial:Notice[]=[['Builds','Android RC4 en recette','Ouvrez la fiche de release dans le Pipeline.'],['Teams','Point de recette','Réunion de démonstration · équipe QA.'],['Slack','Passage de relais','#qa-tf1plus · Vérifier le preroll après reprise.'],['Runs','Rapport de nuit','Witbe · Résultats du jeu de démonstration.']].map(([s,title,detail])=>({id:'seed-'+s,source:source.parse(s),title,detail,origin:'Démo',read:false}));
export function createWorkbenchSlice(set:SetFn,get:GetFn):WorkbenchSlice {
  const save=(patch:Partial<Prefs>)=>{set(patch);if(typeof window==='undefined')return;try{const {folded,muted,deadline,inbox}=get();localStorage.setItem(key,JSON.stringify({folded,muted,deadline,inbox}));}catch{/* stockage privé : session seule */}};
  return {...createHubSlice(set,get),audience:DEMO_AUDIENCE,audienceOrigin:'Démo',setAudience:(rows,origin)=>set({audience:audienceSchema.parse(rows),audienceOrigin:origin}),folded:[],muted:[],deadline:false,inbox:initial,toggleSection:id=>save({folded:toggle(get().folded,id)}),toggleSource:s=>save({muted:toggle(get().muted,s)}),setDeadline:deadline=>save({deadline}),
    notify:n=>{const v=notice.safeParse({...n,read:false});if(v.success&&!get().inbox.some(x=>x.id===n.id))save({inbox:[v.data,...get().inbox].slice(0,80)});},markRead:id=>save({inbox:get().inbox.map(n=>!id||n.id===id?{...n,read:true}:n)}),
    restoreWorkbench:()=>{try{const v=prefs.safeParse(JSON.parse(localStorage.getItem(key)??'null'));if(v.success)set(v.data);}catch{/* préférences corrompues */}},
  };
}