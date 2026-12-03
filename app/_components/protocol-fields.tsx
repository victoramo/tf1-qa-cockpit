'use client';
import { useState } from 'react';
import type { ServiceInput } from '@/lib/integrations/contracts';
export const protocolNames={simulated:'Simulé / Démo',rest:'API REST',mcp:'MCP',webhook:'Webhook'};
export function ProtocolFields({mode,caps}:{mode:ServiceInput['mode'];caps?:string[]}) {
  const [kind,setKind]=useState('http');if(mode==='simulated')return null;
  return <fieldset className="space-y-3 border p-3"><legend className="px-1">Définition serveur</legend>
    {mode==='mcp'&&<label className="block">Transport MCP<select className="field w-full" value={kind} onChange={e=>setKind(e.target.value)}><option value="http">HTTP</option><option value="command">Profil de commande géré</option></select></label>}
    {mode==='mcp'&&kind==='command'?<label className="block">Alias de commande<input name="commandRef" required className="field w-full" placeholder="qa-local"/></label>:<label className="block">Endpoint sans identifiant<input name="endpoint" required type="url" className="field w-full" placeholder="https://service.example/qa"/></label>}
    {mode==='rest'&&<label className="block">Méthode<select name="method" className="field w-full">{['GET','HEAD','POST','PUT','PATCH','DELETE'].map(v=><option key={v}>{v}</option>)}</select></label>}
    <label className="block">Capacités (séparées par des virgules)<input name="capabilities" className="field w-full" defaultValue={caps?.join(', ')??(mode==='webhook'?'events':'health')}/></label>
    <label className="block">Référence de secret (facultative)<input name="secretRef" autoComplete="off" className="field w-full" placeholder="Alias uniquement"/></label>
    <p className="text-xs text-muted-foreground">Aucun mot de passe, jeton ou script. Une modification remplace la définition : renseignez à nouveau les paramètres privés.</p>
  </fieldset>;
}
