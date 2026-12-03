import { z } from 'zod';
import { demoConnector, serviceId, serviceInput, serviceView, type Connector, type ServiceInput } from './integrations/contracts';
import type { EcoService } from './qa-types';
import type { GetFn, SetFn } from './store-types';

const KEY = 'tf1qa.demo-services.v1';
const saved = z.array(serviceView).max(100).refine(list => list.every(s => s.mode === 'simulated' && s.profile === null) && new Set(list.map(s => s.id)).size === list.length);
export interface IntegrationSlice {
  ecosystem: Connector[];
  serverServices: ReturnType<typeof import('./integrations/contracts').publicDefinition>[];
  refreshServerServices: () => Promise<void>;
  integrationMode: 'simulated' | 'connected' | 'unavailable';
  restoreDemoServices: () => void;
  saveDemoService: (id: string, config: ServiceInput) => void;
  removeDemoService: (id: string) => void;
  checkDemoService: (id: string) => void;
}
export function createIntegrationSlice(seed: EcoService[], set: SetFn, get: GetFn): IntegrationSlice {
  const save = (list: Connector[]) => {
    set({ ecosystem: list });
    if (typeof window !== 'undefined') { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* Private browsing: session-only. */ } }
  };
  return { serverServices: [], refreshServerServices: async () => { const {qaApi}=await import('./qa-api');set({serverServices:await qaApi.registry.list()}); }, ecosystem: seed.map(demoConnector), integrationMode: 'simulated',
    restoreDemoServices: () => {
      if (typeof window === 'undefined' || get().integrationMode !== 'simulated') return;
      try { const result = saved.safeParse(JSON.parse(localStorage.getItem(KEY) ?? 'null')); if (result.success) set({ ecosystem: result.data }); } catch { /* Ignore outdated/corrupt preferences. */ }
    },
    saveDemoService: (id, input) => {
      if (get().integrationMode !== 'simulated') throw new Error('Mode simulation requis.');
      serviceId.parse(id); const config = serviceInput.parse(input);
      if (config.mode !== 'simulated' || config.profile) throw new Error('Aucune connexion externe en simulation.');
      const list = get().ecosystem, old = list.find(s => s.id === id);
      if (!old && list.length >= 100) throw new Error('Limite de services atteinte.');
      const entry: Connector = { ...(old ?? demoConnector({ id, name: config.name, role: config.role, status: 'ok', latency: 0, detail: 'Service de démonstration' })), ...config };
      save(old ? list.map(s => s.id === id ? entry : s) : [...list, entry]);
    },
    removeDemoService: id => { if (get().integrationMode === 'simulated') save(get().ecosystem.filter(s => s.id !== id)); },
    checkDemoService: id => { if (get().integrationMode === 'simulated') save(get().ecosystem.map(s => s.id === id && s.enabled ? { ...s, checkedAt: Date.now(), detail: 'Contrôle simulé · aucune requête réseau' } : s)); },
  };
}
