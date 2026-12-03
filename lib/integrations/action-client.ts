import {output,type Action} from './action-contracts';
import type {z} from 'zod';
/** Public request with business IDs only. Provider credentials and destination never enter this module. */
export async function requestAction<K extends Exclude<Action,'publish'>>(op:K,data:unknown):Promise<z.infer<(typeof output)[K]>>{const res=await fetch('/api/integrations/actions/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});const value=await res.json();if(!res.ok)throw new Error(typeof value.error==='string'?value.error:'Opération non confirmée.');return output[op].parse(value) as z.infer<(typeof output)[K]>;}
