'use client';

import { Activity, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronsLeft, ChevronsRight, PanelsLeftBottom, ScanLine, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { isReleaseTarget } from '@/lib/releases';
import { useQa } from '@/lib/qa-store';
import CockpitHeader from './cockpit-header';
import LeftPanel from './left-panel';
import Mirror from './mirror';
import Inspector from './inspector';
import BottomDrawer from './bottom-drawer';

function Panel({ side, label, icon: Icon, open, change, children }: { side: 'preparation' | 'inspector'; label: string; icon: LucideIcon; open: boolean; change: (open: boolean) => void; children: ReactNode }) {
  const rail = useRef<HTMLButtonElement>(null), pane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open && pane.current && getComputedStyle(pane.current).getPropertyValue('--stacked').trim() === '1') {
      pane.current.scrollIntoView({ block: 'start', behavior: 'instant' });
      pane.current.focus({ preventScroll: true });
    }
  }, [open]);
  const Direction = (side === 'preparation') === open ? ChevronsLeft : ChevronsRight;
  return <>
    <button ref={rail} type="button" className={`studio-rail rail-${side}`} data-testid={`${side}-toggle`} aria-label={`${open ? 'Replier' : 'Ouvrir'} : ${label}`} aria-expanded={open} aria-controls={`pane-${side}`} onClick={() => change(!open)}>
      <Icon size={16} aria-hidden /><span>{label}</span><Direction size={14} aria-hidden />
    </button>
    <div ref={pane} tabIndex={-1} id={`pane-${side}`} hidden={!open} className={`studio-pane pane-${side}`}>
      <button type="button" className="studio-back" onClick={() => { change(false); rail.current?.focus(); }}>Retour au miroir</button>
      <Activity mode={open ? 'visible' : 'hidden'}>{children}</Activity>
    </div>
  </>;
}

export default function CockpitClient({ initialDevice, build, campaign }: { initialDevice: string | null; build: string | null; campaign: string | null }) {
  const applied = useRef(false);
  const valid = useQa(s => {
    if (!initialDevice && !build && !campaign) return true;
    const d = s.fleet.find(d => d.id === initialDevice);
    if (!d || d.status === 'hors_ligne') return false;
    if (!build && !campaign) return true;
    const artifact = s.builds.find(b => b.id === build);
    return isReleaseTarget(artifact, d, campaign);
  });
  const [preparation, setPreparation] = useState(false), [inspector, setInspector] = useState(false);
  useEffect(() => {
    if (applied.current || !initialDevice || !valid) return;
    applied.current = true;
    const s = useQa.getState();
    if (build && campaign) s.enterRelease(build, campaign, initialDevice);
    else if (s.activeDeviceId !== initialDevice) s.setActiveDevice(initialDevice);
  }, [initialDevice, build, campaign, valid]);
  useEffect(() => {
    const reveal = () => setInspector(true);
    const unsub = useQa.subscribe((next, prev) => {
      if (next.inspectorTab !== prev.inspectorTab || (next.verdictDraft && next.verdictDraft !== prev.verdictDraft)) reveal();
    });
    window.addEventListener('qa:reveal-inspector', reveal);
    return () => { unsub(); window.removeEventListener('qa:reveal-inspector', reveal); };
  }, []);
  if (!valid) return <section data-testid="invalid-session" className="mx-auto max-w-lg space-y-3 p-8"><h2 className="text-lg font-medium">Session indisponible</h2><p>La cible est inconnue, hors ligne, ou incompatible avec cette release et cette campagne. Aucune installation lancée.</p><Link href="/#pipeline" className="btn">Retour aux builds</Link></section>;
  return <div className="studio-cockpit">
    <CockpitHeader />
    <div className="studio-workspace">
      <Panel side="preparation" icon={PanelsLeftBottom} label="Préparation" open={preparation} change={setPreparation}><LeftPanel /></Panel>
      <Mirror />
      <Panel side="inspector" icon={ScanLine} label="Inspecteur" open={inspector} change={setInspector}><Inspector /></Panel>
    </div>
    <BottomDrawer />
  </div>;
}
