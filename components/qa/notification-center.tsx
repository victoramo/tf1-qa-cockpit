'use client';
import {useState} from 'react';
import {Bell} from 'lucide-react';
import {Sheet,SheetTrigger,SheetContent,SheetHeader,SheetTitle,SheetDescription} from '@/components/ui/sheet';
import {useQa,useShallow} from '@/lib/qa-store';
import {source} from '@/lib/store-workbench';
export default function NotificationCenter(){const {inbox,muted,markRead,toggleSource}=useQa(useShallow(s=>({inbox:s.inbox,muted:s.muted,markRead:s.markRead,toggleSource:s.toggleSource})));const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 const refresh=async()=>{setBusy(true);try{const res=await fetch('/api/integrations/events',{cache:'no-store'});if(!res.ok)throw new Error();const rows=await res.json();if(!Array.isArray(rows))throw new Error();for(const row of rows.slice(0,80).reverse())useQa.getState().notify(row);setMessage('Flux actualisé.');}catch{setMessage('Flux connecté indisponible · historique conservé.');}finally{setBusy(false);}};
 const visible=inbox.filter(n=>!muted.includes(n.source)),unread=visible.filter(n=>!n.read).length;
 return <Sheet><SheetTrigger asChild><button type="button" className="btn-icon relative shrink-0" data-testid="notice-bell" aria-label={'Notifications · '+unread+' non lues'}><Bell size={15}/>{unread>0&&<span aria-hidden className="absolute right-0 top-0 h-2 w-2 rounded-full bg-info"/>}</button></SheetTrigger><SheetContent data-qa-layer className="overflow-y-auto"><SheetHeader><SheetTitle>Centre de notifications</SheetTitle><SheetDescription>{unread} non lues · préférences conservées sur ce navigateur.</SheetDescription></SheetHeader>
 <details className="my-3 border p-2 text-sm"><summary>Sources affichées</summary>{source.options.map(k=><label key={k} className="mt-2 flex gap-2"><input type="checkbox" checked={!muted.includes(k)} onChange={()=>toggleSource(k)}/>{k}</label>)}</details>
 <div className="mb-2"><button className="btn" disabled={busy} onClick={()=>void refresh()}>Actualiser le flux serveur</button><p role="status" className="text-xs">{message}</p></div>
 <button type="button" className="btn" onClick={()=>markRead()} disabled={!inbox.some(n=>!n.read)}>Tout marquer comme lu</button>
 <ul className="mt-3 space-y-2">{visible.map(n=><li key={n.id} className="border p-3"><p className="eyebrow">{n.source} · {n.origin} · {n.read?'Lu':'Non lu'}</p><p className="mt-1 text-sm font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{n.detail}</p>{!n.read&&<button className="btn mt-2" onClick={()=>markRead(n.id)}>Marquer comme lu</button>}</li>)}</ul>{!visible.length&&<p className="text-sm">Aucune notification pour ces sources.</p>}
 </SheetContent></Sheet>;
}