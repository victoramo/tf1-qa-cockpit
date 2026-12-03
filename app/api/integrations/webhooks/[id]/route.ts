import {receive} from '@/lib/integrations/incoming.server';
import {RegistryError} from '@/lib/integrations/registry.server';
export async function POST(req:Request,{params}:{params:Promise<{id:string}>}){try{await receive(req,(await params).id);return new Response(null,{status:204});}catch(e){return Response.json({error:e instanceof RegistryError?e.message:'Webhook indisponible.'},{status:e instanceof RegistryError?e.status:503});}}
