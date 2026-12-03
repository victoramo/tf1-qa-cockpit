'use client';
import {useState} from 'react';
import {requestAction} from '@/lib/integrations/action-client';
import Link from 'next/link';
import {useQa,useShallow} from '@/lib/qa-store';
import {cohortOf,groups,group,coverage,recommend,representatives,shareLabel} from '@/lib/audience';
export function DeadlineSwitch(){const on=useQa(s=>s.deadline);return <button type="button" className="btn" aria-pressed={on} onClick={()=>useQa.getState().setDeadline(!on)}>Deadline courte · {on?'activée':'désactivée'}</button>;}
export default function AudienceCard(){const {fleet,rows,origin,deadline}=useQa(useShallow(s=>({fleet:s.fleet,rows:s.audience,origin:s.audienceOrigin,deadline:s.deadline})));const picks=recommend(fleet,rows);const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const refresh=async()=>{setBusy(true);try{const next=await requestAction('audience',{});useQa.getState().setAudience(next,'Fournisseur GA4');setMessage('Dernière mesure : '+new Date().toLocaleTimeString('fr-FR'));}catch(e){setMessage((e instanceof Error?e.message:'Mesure indisponible.')+' · Dernier jeu de données conservé.');}finally{setBusy(false);}};
 return <section data-testid="audience-card" aria-label="Audience Google Analytics" className="panel space-y-3 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><p className="eyebrow">Google Analytics · {origin}</p><h4 className="font-medium">Top 3 par catégorie et écosystème</h4><p className="text-xs text-muted-foreground">Part de l’audience totale · une entrée par cohorte mesurée.</p></div><DeadlineSwitch/></div>
 <div className="flex flex-wrap items-center gap-2"><button className="btn" disabled={busy} onClick={()=>void refresh()}>Charger les mesures GA4</button><span className="text-xs" role="status">{message}</span></div>
 <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{groups.map(k=>{const top=representatives(fleet.filter(d=>group(d)===k),rows);return <div className="border p-3" key={k}><h5 className="mb-2 text-sm font-medium">{k}</h5>{!top.length?<p className="text-xs text-muted-foreground">N/D · aucune cohorte mesurée</p>:<ol className="space-y-1 text-xs">{top.map(d=><li key={d.id} className="flex justify-between gap-2">{d.status==='hors_ligne'?<span>{d.short} · hors ligne</span>:<Link aria-label={'Ouvrir '+d.short+' dans le cockpit'} className="underline" href={'/cockpit?device='+encodeURIComponent(d.id)}>{d.short}</Link>}<strong>{shareLabel(cohortOf(d.id,rows)?.share)}</strong></li>)}</ol>}</div>;})}</div>
 {deadline&&<p className="text-xs" role="status">Priorité disponible : {picks.map(d=>d.short).join(' · ')||'Aucune cible mesurée'} — couverture {shareLabel(coverage(picks.map(d=>d.id),rows))}</p>}
 </section>;
}