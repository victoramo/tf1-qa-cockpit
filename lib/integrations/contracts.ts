import { z } from 'zod';
import type { EcoService } from '../qa-types';

export const serviceId = z.string().regex(/^[a-z][a-z0-9-]{0,47}$/);
export const protocol = z.enum(['simulated', 'rest', 'mcp', 'webhook']);
const capabilities = z.array(z.string().regex(/^[a-zA-Z][a-zA-Z0-9._:-]{0,63}$/)).max(32)
  .refine(list => new Set(list).size === list.length);
export const serviceInput = z.strictObject({ name: z.string().trim().min(1).max(72), role: z.string().trim().min(1).max(90), icon: z.enum(['service','build','analytics','chat','test','calendar']), mode: protocol, enabled: z.boolean(), interval: z.number().int().min(15).max(3600), profile: serviceId.nullable() });
export type ServiceInput = z.infer<typeof serviceInput>;
export const serviceView = serviceInput.extend({ id: serviceId, status: z.enum(['ok','degrade','ko']), latency: z.number().int().min(0), detail: z.string().max(240), checkedAt: z.number().int().nullable(), capabilities });

// Déclaration uniquement : en 2C, autoriser séparément chaque destination avant tout appel.
const endpoint = z.string().trim().min(1).max(2048).refine(value => {
  try {
    const u = new URL(value);
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);
    return !u.username && !u.password && !/[?#\s\\]/.test(value) &&
      (u.protocol === 'https:' || (u.protocol === 'http:' && loopback));
  } catch { return false; }
});
const secretRef = serviceId.optional(); // alias de coffre/profil, pas une valeur ni un nom de variable à résoudre ici
const fields = serviceInput.omit({ profile: true, mode: true }).extend({ id: serviceId, capabilities });
export const registryDefinition = z.discriminatedUnion('mode', [
  fields.extend({ mode: z.literal('simulated') }),
  fields.extend({ mode: z.literal('rest'), endpoint, method: z.enum(['GET','HEAD','POST','PUT','PATCH','DELETE']), secretRef }),
  fields.extend({ mode: z.literal('webhook'), endpoint, method: z.literal('POST'), secretRef }),
  fields.extend({ mode: z.literal('mcp'), endpoint: endpoint.optional(), commandRef: serviceId.optional(), secretRef }),
]).refine(s => s.mode !== 'mcp' || Boolean(s.endpoint) !== Boolean(s.commandRef));
export type RegistryDefinition = z.infer<typeof registryDefinition>;

// Projection positive : un nouveau champ privé ajouté au contrat ne sort pas par inadvertance.
export function publicDefinition({ id, name, role, icon, enabled, interval, mode, capabilities }: RegistryDefinition) {
  return { id, name, role, icon, enabled, interval, mode, capabilities };
}
export type Connector = z.infer<typeof serviceView>;
export type Capability = Connector['capabilities'][number];
export function demoConnector(s: EcoService): Connector {
  return { ...s, mode: 'simulated', enabled: true, interval: 60, profile: null, checkedAt: null, icon: s.id === 'slack' ? 'chat' : s.id === 'tars' || s.id === 'witbe' ? 'test' : 'service', capabilities: ['health'] };
}
export function healthTotals(services: Connector[]) {
  const active = services.filter(s => s.enabled), real = active.filter(s => s.mode !== 'simulated');
  return { active: active.length, ok: active.filter(s => s.status === 'ok').length, connected: real.length, connectedOk: real.filter(s => s.checkedAt !== null && s.status === 'ok').length, simulated: active.length - real.length };
}
