// Store global du QA Cockpit (zustand) — sélecteurs fins pour éviter les re-renders inutiles.
import { create } from 'zustand';
import { createCoreSlice, createInitialData } from './store-core';
import { createOpsSlice } from './store-ops';
import { createPlayerSlice } from './store-player';
import type { QaState } from './store-types';

export const useQa = create<QaState>()((set, get) => ({
  ...createInitialData(),
  ...createCoreSlice(set, get),
  ...createOpsSlice(set, get),
  ...createPlayerSlice(set, get),
}));

export { useShallow } from 'zustand/react/shallow';
