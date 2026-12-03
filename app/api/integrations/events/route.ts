import {listEvents} from '@/lib/integrations/incoming.server';
import {authorizeRegistry,RegistryError} from '@/lib/integrations/registry.server';
const headers={'Cache-Control':'private, no-store'};
export async function GET(req:Request){try{if(await authorizeRegistry(req)!=='verified')throw new RegistryError(403,'Flux connecté indisponible en démo.');return Response.json(listEvents(),{headers});}catch(e){return Response.json({error:e instanceof RegistryError?e.message:'Flux indisponible.'},{status:e instanceof RegistryError?e.status:503,headers});}}
