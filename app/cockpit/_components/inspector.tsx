'use client';

import { BarChart3, ClipboardCheck, Megaphone, type LucideIcon } from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import type { InspectorTab } from '@/lib/store-types';
import InspectorData from './inspector-data';
import InspectorPub from './inspector-pub';
import InspectorFil from './inspector-fil';

const qa = useQa.getState;
const TABS: { id: InspectorTab; label: string; icon: LucideIcon }[] = [
  { id: 'data', label: 'Data / TMS', icon: BarChart3 },
  { id: 'pub', label: 'Pub', icon: Megaphone },
  { id: 'fil', label: 'Fil & Validation', icon: ClipboardCheck },
];

/** Colonne 3 — Inspecteur : hits Data/TMS, pub, fil des gestes & validation. */
export default function Inspector() {
  const { tab, draft, adLive } = useQa(useShallow((s) => ({ tab: s.inspectorTab, draft: s.verdictDraft !== null, adLive: s.app?.ad !== null })));

  return (
    <aside aria-label="Inspecteur" className="flex h-[720px] min-w-0 flex-col border-t border-border bg-card lg:col-span-2 xl:col-span-1 xl:h-auto xl:min-h-0 xl:border-l xl:border-t-0">
      <div role="tablist" aria-label="Onglets de l’inspecteur" className="grid shrink-0 grid-cols-3 border-b border-border">
        {TABS.map((t, i: number) => {
          const active = t.id === tab;
          const Icon = t.icon;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={active} onClick={() => qa().setInspectorTab(t.id)}
              className={`relative flex items-center justify-center gap-1.5 px-2 py-2 text-[0.72rem] font-medium transition-colors ${i > 0 ? 'border-l border-border' : ''} ${
                active ? 'bg-info/10 text-info shadow-[inset_0_-2px_0_hsl(var(--info))]' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              }`}>
              <Icon className="h-3.5 w-3.5" aria-hidden />
              {t.label}
              {t.id === 'pub' && adLive && <span className="pulse-dot h-1.5 w-1.5 bg-pub" aria-label="pub en cours" />}
              {t.id === 'fil' && draft && <span className="border border-info/60 bg-info/15 px-1 text-[0.58rem] text-info" aria-label="verdict à confirmer">1</span>}
            </button>
          );
        })}
      </div>
      <div role="tabpanel" className="flex min-h-0 flex-1 flex-col">
        {tab === 'data' && <InspectorData />}
        {tab === 'pub' && <div className="min-h-0 flex-1 overflow-y-auto"><InspectorPub /></div>}
        {tab === 'fil' && <div className="min-h-0 flex-1 overflow-y-auto"><InspectorFil /></div>}
      </div>
    </aside>
  );
}
