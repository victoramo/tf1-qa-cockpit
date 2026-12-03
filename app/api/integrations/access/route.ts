import {registryAccess,RegistryError} from '@/lib/integrations/registry.server';
const headers={'Cache-Control':'private, no-store'};
export async function GET(req:Request){try{return Response.json(await registryAccess(req),{headers});}catch(e){return Response.json({error:'Accès refusé.'},{status:e instanceof RegistryError?e.status:503,headers});}}
