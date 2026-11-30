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
    return () => ids.forEach((id: ReturnType<typeof setInterval>) => clearInterval(id));
  }, []);

  useEffect(() => {
    const cockpit = pathname.startsWith('/cockpit');
    const onKey = (e: KeyboardEvent) => {
      const s = useQa.getState();
      const key = e.key ?? '';
      if ((e.ctrlKey || e.metaKey) && key.toLowerCase() === 'k') {
        e.preventDefault();
        s.setOverlay(s.overlay === 'cli' ? null : 'cli');
        return;
      }
      if (key === 'Escape') {
        if (s.overlay) s.setOverlay(null);
        else if (cockpit) s.back();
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
        case '1': s.setHitFilter('all'); s.setInspectorTab('data'); break;
        case '2': s.setHitFilter('data'); s.setInspectorTab('data'); break;
        case '3': s.setHitFilter('pub'); s.setInspectorTab('data'); break;
        default: break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pathname]);

  return null;
}
