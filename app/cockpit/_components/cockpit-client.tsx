'use client';

import { useEffect, useRef } from 'react';
import { useQa } from '@/lib/qa-store';
import type { FleetDevice } from '@/lib/qa-types';
import CockpitHeader from './cockpit-header';
import LeftPanel from './left-panel';
import Mirror from './mirror';
import Inspector from './inspector';
import BottomDrawer from './bottom-drawer';

export default function CockpitClient({ initialDevice }: { initialDevice: string | null }) {
  const applied = useRef(false);

  useEffect(() => {
    if (applied.current || !initialDevice) return;
    applied.current = true;
    const s = useQa.getState();
    if (s.activeDeviceId !== initialDevice && (s.fleet ?? []).some((d: FleetDevice) => d?.id === initialDevice)) s.setActiveDevice(initialDevice);
  }, [initialDevice]);

  return (
    <div className="flex flex-col xl:h-[calc((100vh_-_3rem)_/_var(--qa-zoom,1))]">
      <CockpitHeader />
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_440px]">
        <LeftPanel />
        <Mirror />
        <Inspector />
      </div>
      <BottomDrawer />
    </div>
  );
}
