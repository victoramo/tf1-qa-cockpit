import {z} from 'zod';
import {authorizeRegistry,RegistryError} from '@/lib/integrations/registry.server';
import {boundedJson} from '@/lib/integrations/transport.server';
import {providerAction,resolveAction} from '@/lib/integrations/actions.server';
const exposed=z.enum(['audience','diagnostics','install','document']);const headers={'Cache-Control':'private, no-store'};
export async function POST(req:Request,{params}:{params:Promise<{operation:string}>}){try{if(await authorizeRegistry(req)!=='verified')throw new RegistryError(403,'Opération connectée interdite en démo.');const op=exposed.safeParse((await params).operation);if(!op.success)throw new RegistryError(404,'Opération indisponible.');const data=await boundedJson(new Response(req.body),4096);const result=await providerAction(op.data,data,await resolveAction(op.data));return Response.json(result,{headers});}catch(e){return Response.json({error:e instanceof RegistryError?e.message:'Service indisponible.'},{status:e instanceof RegistryError?e.status:503,headers});}}
