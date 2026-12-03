import { registryDefinition, serviceId } from '@/lib/integrations/contracts';
import { probeService } from '@/lib/integrations/transport.server';
import { privateDefinition, authorizeRegistry, changeRegistry, readRegistry, RegistryError } from '@/lib/integrations/registry.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store' };
const maxBody = 16 * 1024;

async function definition(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RegistryError(415, 'Corps JSON requis.');
  }
  const tooLarge = () => new RegistryError(413, 'Définition trop volumineuse.');
  if (Number(request.headers.get('content-length')) > maxBody) throw tooLarge();
  const reader = request.body?.getReader();
  if (!reader) throw new RegistryError(400, 'Définition manquante.');
  const parts: Uint8Array[] = [];
  let length = 0;
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.byteLength;
      if (length > maxBody) { await reader.cancel(); throw tooLarge(); }
      parts.push(part.value);
    }
    return registryDefinition.parse(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(parts))));
  } catch (e) {
    if (e instanceof RegistryError) throw e;
    throw new RegistryError(400, 'Définition de service invalide.');
  } finally { reader.releaseLock(); }
}

type Context = { params: Promise<{ entry?: string[] }> };
async function handle(request: Request, context: Context) {
  try {
    const realm = await authorizeRegistry(request);
    const { entry = [] } = await context.params;
    const id = entry[0];
    if (entry.length === 2 && entry[1] === 'health' && request.method === 'POST' && serviceId.safeParse(id).success) {
      if(realm !== 'verified') throw new RegistryError(403,'Aucun appel externe avec un rôle de démo.');
      return Response.json(await probeService(await privateDefinition(realm,id)),{headers});
    }
    if (entry.length > 1 || (id !== undefined && !serviceId.safeParse(id).success)) throw new RegistryError(404, 'Service introuvable.');
    switch (request.method) {
      case 'GET': case 'HEAD': {
        const data = await readRegistry(realm, id);
        return request.method === 'HEAD' ? new Response(null, { headers }) : Response.json(data, { headers });
      }
      case 'POST': case 'PUT': {
        const create = request.method === 'POST';
        if (create === Boolean(id)) break;
        const service = await definition(request);
        if (id && service.id !== id) throw new RegistryError(400, 'Identifiant incohérent.');
        const data = await changeRegistry(realm, { kind: create ? 'create' : 'replace', service });
        return Response.json(data, { status: create ? 201 : 200, headers });
      }
      case 'DELETE': {
        if (!id) break;
        await changeRegistry(realm, { kind: 'remove', id });
        return new Response(null, { status: 204, headers });
      }
    }
    return new Response(null, { status: 405, headers: { ...headers, Allow: id ? 'GET, HEAD, PUT, DELETE' : 'GET, HEAD, POST' } });
  } catch (e) {
    const error = e instanceof RegistryError ? e : new RegistryError(503, 'Registre serveur indisponible.');
    return Response.json({ error: error.message }, { status: error.status, headers });
  }
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
