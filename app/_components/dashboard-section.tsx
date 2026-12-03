'use client';
import type {ReactNode} from 'react';
import {ChevronDown,ChevronRight} from 'lucide-react';
import {useQa} from '@/lib/qa-store';
import type {Section} from '@/lib/store-workbench';
export default function DashboardSection({id,title,children}:{id:Section;title:string;children:ReactNode}) {
 const closed=useQa(s=>s.folded.includes(id));const Icon=closed?ChevronRight:ChevronDown;
 return <div id={'section-'+id} className="scroll-mt-16"><button type="button" className="mb-3 flex w-full items-center gap-2 border-b py-2 text-left font-medium" data-testid={'fold-'+id} aria-label={(closed?'Afficher ':'Replier ')+title} aria-expanded={!closed} aria-controls={'body-'+id} onClick={()=>useQa.getState().toggleSection(id)}><Icon size={16}/>{title}<span className="ml-auto text-xs font-normal text-muted-foreground">{closed?'Afficher':'Replier'}</span></button><div hidden={closed} id={'body-'+id}>{children}</div></div>;
}