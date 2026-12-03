import { test, expect } from '@playwright/test';
import { probeService } from '../../lib/integrations/transport.server';
const service = { id:'build-ci', mode:'rest' as const, endpoint:'https://qa.example.invalid/health', method:'GET' as const, enabled:true, icon:'build' as const, name:'CI', role:'Builds', capabilities:['health'], interval:60 };
test('santé connectée : profil exact requis, pas de repli après une erreur fournisseur', async () => {
  let calls = 0;
  const transport = async () => { calls++; return new Response(null,{status:503}); };
  await expect(probeService(service, [], transport)).rejects.toThrow(/profil/i);
  expect(calls).toBe(0);
  await expect(probeService(service,[{id:service.id, endpoint:service.endpoint, mode:'rest'}],transport)).rejects.toThrow(/fournisseur/i);
  expect(calls).toBe(1);
});
