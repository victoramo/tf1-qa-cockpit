'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Activity, Boxes, CalendarDays, CheckCheck, MessageSquare, Plus, Server, Settings2 } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ServiceBadge } from '@/components/qa/status';
import HubLauncher from './hub-launcher';
import { qaApi } from '@/lib/qa-api';
import { ProtocolFields, protocolNames } from './protocol-fields';
import { healthTotals, registryDefinition, serviceInput, type publicDefinition, type Connector, type ServiceInput } from '@/lib/integrations/contracts';
import { useQa } from '@/lib/qa-store';

const icons = { service: Server, build: Boxes, chat: MessageSquare, test: CheckCheck, calendar: CalendarDays, analytics: Activity };
const labels = { service: 'Service', build: 'Builds', chat: 'Messages', test: 'Tests', calendar: 'Calendrier', analytics: 'Audience' };
const empty: ServiceInput = { name: '', role: '', icon: 'service', mode: 'simulated', enabled: true, interval: 60, profile: null };

function ServiceEditor({ service, remote=false, close, returnFocus }: { service?: Connector | ReturnType<typeof publicDefinition>; remote?:boolean; close: () => void; returnFocus: () => void }) {
  const [name, setName] = useState(service?.name ?? ''), [role, setRole] = useState(service?.role ?? '');
  const [icon, setIcon] = useState<ServiceInput['icon']>(service?.icon ?? 'service');
  const [enabled, setEnabled] = useState(service?.enabled ?? true);
  const [error, setError] = useState(''), [removing, setRemoving] = useState(false);
  const [protocol,setProtocol]=useState<ServiceInput['mode']>(service?.mode??'simulated');
  const [busy,setBusy]=useState(false);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if(busy)return;
    if(protocol!=='simulated'||remote){
      const values=new FormData(event.currentTarget);const get=(k:string)=>String(values.get(k)??'').trim();
      const config=registryDefinition.safeParse({id:remote?service?.id:get('serviceId')||'svc-'+crypto.randomUUID(),name,role,icon,enabled,interval:service?.interval??60,mode:protocol,capabilities:get('capabilities').split(',').map(x=>x.trim()).filter(Boolean),
        ...(get('endpoint')?{endpoint:get('endpoint')} : {}),...(get('commandRef')?{commandRef:get('commandRef')} : {}),...(get('secretRef')?{secretRef:get('secretRef')} : {}),...(protocol==='webhook'?{method:'POST'}:protocol==='rest'?{method:get('method')}:{})});
      if(!config.success){setError('Définition invalide : vérifiez endpoint, capacités et alias.');return;}
      setBusy(true);try{await qaApi.registry.save(config.data,remote);await useQa.getState().refreshServerServices();close();}catch(e){setError(e instanceof Error?e.message:'Registre indisponible.');}finally{setBusy(false);}return;
    }
    const result = serviceInput.safeParse({ ...empty, name, role, icon, enabled, interval: service?.interval ?? 60 });
    if (!result.success) { setError('Renseignez le nom et la fonction du service.'); return; }
    try {
      const id = service?.id ?? 'demo-' + crypto.randomUUID();
      useQa.getState().saveDemoService(id, result.data);
      close();
    } catch { setError('Enregistrement impossible. Vérifiez le mode et la limite de 100 services.'); }
  };
  return <Sheet open onOpenChange={open => { if (!open) close(); }}><SheetContent data-qa-layer data-testid="service-editor" className="overflow-y-auto" onCloseAutoFocus={event => { event.preventDefault(); returnFocus(); }}>
    <SheetHeader><SheetTitle>{service ? 'Configurer ' + service.name : 'Ajouter un service'}</SheetTitle><SheetDescription>{protocol==='simulated'&&!remote?'Service simulé, conservé dans ce navigateur.':'Configuration conservée côté serveur. Aucun appel fournisseur à l’enregistrement.'}</SheetDescription></SheetHeader>
    <form onSubmit={save} className="mt-5 space-y-4 text-sm">
      <label className="block">Protocole<select className="field w-full" value={protocol} onChange={e=>{setError('');setProtocol(e.target.value as ServiceInput['mode']);}}>{Object.entries(protocolNames).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label className="block">Nom du service<input required maxLength={72} className="field mt-1 block w-full" value={name} onChange={e => setName(e.target.value)} /></label>
      <label className="block">Fonction<input required maxLength={90} className="field mt-1 block w-full" value={role} onChange={e => setRole(e.target.value)} /></label>
      <label className="block">Icône<select className="field mt-1 block w-full" value={icon} onChange={e => setIcon(e.target.value as ServiceInput['icon'])}>{serviceInput.shape.icon.options.map(key => <option key={key} value={key}>{labels[key]}</option>)}</select></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />Service actif</label>
      {protocol!=='simulated'&&!remote&&<label className="block">Identifiant du profil serveur<input className="field w-full" name="serviceId" maxLength={48} placeholder="Ex. ga4-recette (facultatif)"/></label>}
      <ProtocolFields key={protocol} mode={protocol} caps={service?.capabilities}/>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="flex gap-2"><button disabled={busy} className="btn-primary" type="submit">Enregistrer</button><button type="button" className="btn" onClick={close}>Annuler</button></div>
    </form>
    {service && <div className="mt-6 space-y-2 border-t pt-4 text-sm">{removing ? <><p>Retirer {service.name} du registre {remote?'serveur':'de ce navigateur'} ?</p><button type="button" className="btn" disabled={busy} onClick={async () => {setBusy(true);try { if(remote){await qaApi.registry.remove(service.id);await useQa.getState().refreshServerServices();}else useQa.getState().removeDemoService(service.id);close();}catch(e){setError(e instanceof Error?e.message:'Suppression impossible.');}finally{setBusy(false);} }}>Confirmer la suppression</button> <button type="button" className="btn" onClick={() => setRemoving(false)}>Conserver</button></> : <button type="button" className="btn" onClick={() => setRemoving(true)}>Supprimer le service</button>}</div>}
  </SheetContent></Sheet>;
}

/** Même liste, mêmes compteurs et actions dans les deux vues Santé. */
export default function ServiceRegistry() {
  const services = useQa(s => s.ecosystem), mode = useQa(s => s.integrationMode);
  const [editing, setEditing] = useState<{ id?: string; remote?:boolean } | null>(null);
  const opener = useRef<HTMLButtonElement>(null), add = useRef<HTMLButtonElement>(null);
  const rows=useQa(s=>s.serverServices);const [serverMsg,setServerMsg]=useState('');
  const [access,setAccess]=useState<{realm:string;role:string}|null>(null),[checks,setChecks]=useState<Record<string,string>>({});
  const refresh=async()=>{try{setChecks({});const res=await fetch('/api/integrations/access',{cache:'no-store'});setAccess(res.ok?await res.json():null);await useQa.getState().refreshServerServices();setServerMsg('Registre actualisé.');}catch(e){setServerMsg(e instanceof Error?e.message:'Registre indisponible.');}};
  const counts = healthTotals(services);
  const open = (button: HTMLButtonElement, id?: string) => { opener.current = button; setEditing({ id }); };
  const restoreFocus = () => (opener.current?.isConnected ? opener.current : add.current)?.focus();
  return <section className="min-w-0 space-y-3" aria-label="Registre des services">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="text-sm font-medium">Services QA</h4><p className="text-xs text-muted-foreground" data-testid="service-summary">{counts.simulated} simulés · {counts.connected} connectés · {counts.ok}/{counts.active} actifs opérationnels</p></div>
      {mode === 'simulated' && <button ref={add} type="button" className="btn" aria-haspopup="dialog" data-testid="service-add" onClick={e => open(e.currentTarget)}><Plus size={14} />Ajouter un service</button>}</div>
    <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{services.map(s => {
      const Icon = icons[s.icon];
      return <li key={s.id} data-testid="service-tile" className="space-y-2 border bg-card p-3 text-xs shadow-sm">
        <div className="flex items-start justify-between gap-2"><span className="flex items-center gap-1.5 break-words text-sm font-medium"><Icon size={15} aria-hidden />{s.name}</span>{s.enabled ? <ServiceBadge s={s.status} /> : <span className="text-muted-foreground">Désactivé</span>}</div>
        <p className="text-muted-foreground">{s.role} · {s.mode === 'simulated' ? 'Simulé' : s.mode.toUpperCase()}</p><p>{s.detail}</p>
        <p className="font-mono text-muted-foreground">{s.latency} ms · {s.checkedAt ? 'Contrôlé à ' + new Date(s.checkedAt).toLocaleTimeString('fr-FR') : 'Pas de contrôle manuel'}</p>
        {mode === 'simulated' && <div className="flex flex-wrap gap-1"><button type="button" className="btn" disabled={!s.enabled} aria-label={'Tester ' + s.name} onClick={() => useQa.getState().checkDemoService(s.id)}>Tester</button><button type="button" className="btn" aria-label={'Configurer ' + s.name} aria-haspopup="dialog" onClick={e => open(e.currentTarget, s.id)}><Settings2 size={13} />Configurer</button></div>}
      </li>;
    })}</ul>
    {!services.length && <p className="text-sm text-muted-foreground">Aucun service configuré.</p>}
    <HubLauncher/>
    <details className="border p-3 text-xs" onToggle={e=>{if(e.currentTarget.open)void refresh();}}><summary className="cursor-pointer font-medium">Profils serveur · REST / MCP / Webhook</summary>
      <p className="my-2 text-muted-foreground">Une définition n’est pas une connexion vérifiée. Le rôle local ne contacte aucun fournisseur.</p>
      <p data-testid="registry-access">{access?(access.role==='admin'?'Administration':'Lecture seule')+' · '+(access.realm==='demo'?'Instance de démonstration':'Identité vérifiée'):'Droits serveur indisponibles'}</p>
      <button className="btn" onClick={()=>void refresh()}>Actualiser les profils</button><p role="status">{serverMsg}</p>
      {rows.map(row=><div key={row.id} className="mt-2 flex flex-wrap items-center gap-2"><strong>{row.name}</strong> · {protocolNames[row.mode]} · {row.enabled?(checks[row.id]??'Déclaré · connexion non vérifiée'):'Désactivé'}<button disabled={access?.role!=='admin'} className="btn" onClick={e=>{opener.current=e.currentTarget;setEditing({id:row.id,remote:true});}}>Configurer {row.name}</button><button className="btn" disabled={!row.enabled||access?.realm!=='verified'||access.role!=='admin'} onClick={async()=>{try{const x=await qaApi.registry.health(row.id);setChecks(v=>({...v,[row.id]:'Connecté · sonde réussie'}));setServerMsg(row.name+' : OK · '+x.latencyMs+' ms');}catch(e){setChecks(v=>({...v,[row.id]:'Connexion non confirmée'}));setServerMsg(row.name+' : '+(e instanceof Error?e.message:'Indisponible'));}}}>Sonder {row.name}</button></div>)}
    </details>
    {editing && <ServiceEditor remote={editing.remote} service={(editing.remote?rows:services).find(s => s.id === editing.id)} close={() => setEditing(null)} returnFocus={restoreFocus} />}
  </section>;
}
