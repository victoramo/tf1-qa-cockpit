// Store global du QA Cockpit (zustand) — sélecteurs fins pour éviter les re-renders inutiles.
import { create } from 'zustand';
import { createCoreSlice, createInitialData } from './store-core';
import { createWorkbenchSlice } from './store-workbench';
import { createIntegrationSlice } from './store-integrations';
import { createOpsSlice } from './store-ops';
import { createReleaseSlice } from './store-releases';
import { createPlayerSlice } from './store-player';
import type { QaState } from './store-types';

export const useQa = create<QaState>()((set, get) => {
  const initial = createInitialData();
  return { ...initial,
  ...createWorkbenchSlice(set,get),
  ...createIntegrationSlice(initial.ecosystem, set, get),
  ...createCoreSlice(set, get),
  ...createOpsSlice(set, get),
  ...createPlayerSlice(set, get),
  ...createReleaseSlice(set, get),
  };
});

export { useShallow } from 'zustand/react/shallow';
