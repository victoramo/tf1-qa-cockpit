import {z} from 'zod';
import type {FleetDevice} from './qa-types';
export const audienceSchema=z.array(z.strictObject({cohort:z.string().min(1).max(64),devices:z.array(z.string().min(1).max(48)).min(1).max(64),share:z.number().min(0).max(100)})).max(256).refine(rows=>{
 const ids=rows.flatMap(r=>r.devices);return new Set(ids).size===ids.length&&new Set(rows.map(r=>r.cohort)).size===rows.length&&rows.reduce((sum,r)=>sum+r.share,0)<=100.00001;
});
export type Audience=z.infer<typeof audienceSchema>;
const row=(cohort:string,share:number,...devices:string[])=>({cohort,share,devices});
// Parts d'audience fictives du même échantillon, non exhaustives. Un robot et sa box représentent la même cohorte.
export const DEMO_AUDIENCE:Audience=[row('iphone15',13,'ip15'),row('iphone13',9,'ip13'),row('galaxy-s24',12,'s24'),row('pixel8',6,'px8'),row('ipad-air',7,'ipad'),row('livebox7',10,'livebox','witbe1'),row('sfr8',6,'sfr','witbe2'),row('bbox4k',4,'bbox','witbe4'),row('tizen',5,'tizen'),row('chrome-mac',8,'chrome','sample'),row('safari-mac',5,'safari'),row('firefox-win',3,'firefox')];
export const cohortOf=(id:string,rows:Audience)=>rows.find(r=>r.devices.includes(id));
export const shareLabel=(n:number|null|undefined)=>n==null?'N/D':n.toLocaleString('fr-FR',{maximumFractionDigits:2})+' %';
export function coverage(ids:string[],rows:Audience){const selected=rows.filter(r=>r.devices.some(id=>ids.includes(id)));return selected.length?selected.reduce((a,r)=>a+r.share,0):null;}
export function ranked(devices:FleetDevice[],rows:Audience){return [...devices].sort((a,b)=>(cohortOf(b.id,rows)?.share??-1)-(cohortOf(a.id,rows)?.share??-1));}
export function representatives(devices:FleetDevice[],rows:Audience){const seen=new Set<string>();return ranked(devices,rows).filter(d=>{const c=cohortOf(d.id,rows);if(!c||seen.has(c.cohort))return false;seen.add(c.cohort);return true;}).slice(0,3);}
export const recommend=(devices:FleetDevice[],rows:Audience)=>representatives(devices.filter(d=>d.status==='dispo'),rows);
export const groups=['Mobile · Android','Mobile · iOS','Tablette · Android','Tablette · iPadOS','IPTV / TV','Web'] as const;
export function group(d:FleetDevice){return d.platform==='tv'?groups[4]:d.platform==='web'?groups[5]:d.frame==='tablet'?(d.os==='Android'?groups[2]:groups[3]):d.os==='Android'?groups[0]:groups[1];}
