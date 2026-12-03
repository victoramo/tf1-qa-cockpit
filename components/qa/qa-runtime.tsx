'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useQa } from '@/lib/qa-store';
import type { TvKey } from '@/lib/store-types';

const TV_KEYS: Record<string, TvKey> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Backspace: 'back' };

function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  const tag = el?.tagName ?? '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el?.isContentEditable;
}

/** Moteur temps réel (tickers) + raccourcis clavier globaux. Ne rend rien. */
export default function QaRuntime() {
  const pathname = usePathname() ?? '/';

  useEffect(() => {
    const q = () => useQa.getState();
    q().restoreDemoServices();
    q().restoreWorkbench();
    const unsub=useQa.subscribe((s,prev)=>{
      if(s.builds!==prev.builds)for(const b of s.builds){if(b.status==='livre'&&prev.builds.find(x=>x.id===b.id)?.status==='en_cours')s.notify({id:'build-'+b.id+'-'+b.number,source:'Builds',title:b.target+' '+b.version+' livrée',detail:b.note,origin:'Démo'});}
      if(s.autoRun.status==='done'&&prev.autoRun.status==='running')s.notify({id:'run-'+s.session+'-'+Date.now(),source:'Runs',title:'Rejeu Witbe terminé',detail:s.activeExecution+' · '+s.autoRun.captures.length+' captures',origin:'Démo'});
      if(s.anomalies!==prev.anomalies&&s.activeExecution===prev.activeExecution){const a=s.anomalies[0];if(a?.slack&&!prev.anomalies.some(x=>x.key===a.key))s.notify({id:'slack-'+a.key,source:'Slack',title:a.key+' · Anomalie partagée',detail:a.title.slice(0,300),origin:'Démo'});}
    });
    q().tickClock();
    const ids = [
      setInterval(() => q().tickClock(), 1000),
      setInterval(() => q().tickPlayback(), 700),
      setInterval(() => q().tickDownloads(), 350),
      setInterval(() => q().tickInstalls(), 220),
      setInterval(() => q().tickJdd(), 300),
      setInterval(() => {
        const s = q();
        s.tickPipeline();
        s.tickParallel();
        s.tickAutoRun();
        s.tickDump();
      }, 1200),
      setInterval(() => q().tickHealth(), 2500),
    ];
    return () => {unsub();ids.forEach((id: ReturnType<typeof setInterval>) => clearInterval(id));};
  }, []);

  useEffect(() => {
    const cockpit = pathname.startsWith('/cockpit');
    const onKey = (e: KeyboardEvent) => {
      const s = useQa.getState();
      const key = e.key ?? '';
      const target = e.target instanceof Element ? e.target : null;
      // Les widgets portalisés gèrent Échap, les flèches, les lettres et le retour de focus.
      if (e.defaultPrevented || target?.closest('[data-qa-layer]') || document.querySelector('[data-qa-layer][data-state="open"]')) return;
      if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'k') {
        e.preventDefault();
        s.setOverlay(s.overlay === 'cli' ? null : 'cli');
        return;
      }
      if (key === 'Escape') {
        if (s.overlay) s.setOverlay(null);
        else if (cockpit && !isTyping(e.target)) s.back();
        return;
      }
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (key === '?') {
        e.preventDefault();
        s.setOverlay(s.overlay === 'help' ? null : 'help');
        return;
      }
      if (s.overlay || !cockpit) return;
      const tag = (e.target as HTMLElement | null)?.tagName ?? '';
      const onControl = tag === 'BUTTON' || tag === 'A';
      const active = s.fleet.find((d) => d.id === s.activeDeviceId);
      if (target?.closest('[aria-haspopup]') && (key.startsWith('Arrow') || key === 'Enter' || key === ' ')) return;
      if (active?.frame === 'tv' && TV_KEYS[key] && !(onControl && key === 'Enter')) {
        e.preventDefault();
        s.tvKey(TV_KEYS[key]);
        return;
      }
      switch (key.toLowerCase()) {
        case ' ':
          if (onControl) return;
          e.preventDefault();
          s.togglePlay();
          break;
        case 'r': s.rotate(); break;
        case 'n': s.cycleNetwork(); break;
        case 'o': s.toggleOffline(); break;
        case 'a': s.openAnomalyDraft(); break;
        case 'v': s.openVerdict(); break;
        case 'c': s.clearHits(); break;
        case 'p': s.togglePauseCapture(); break;
        case '1': case '2': case '3':
          s.setHitFilter(key === '1' ? 'all' : key === '2' ? 'data' : 'pub');
          s.setInspectorTab('data');
          window.dispatchEvent(new Event('qa:reveal-inspector'));
          break;
        default: break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pathname]);

  return null;
}
