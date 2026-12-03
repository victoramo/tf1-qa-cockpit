import { ANDROID_EXECUTION, CAMPAIGNS, isReleaseTarget, seedAndroidTests, seedReleases, type Release } from './releases';
import { CAMPAIGN } from './mock-fleet';
import type { QaData, GetFn, SetFn } from './store-types';
import { newSession } from './store-core';

type CampaignWork = Pick<QaData, 'tests' | 'currentTestId' | 'anomalies' | 'captures' | 'hits' | 'actions' | 'queue' | 'network' | 'lastOnlineNetwork' | 'autoRun'>;
function campaignWork({ tests, currentTestId, anomalies, captures, hits, actions, queue, network, lastOnlineNetwork, autoRun }: QaData): CampaignWork {
  return { tests, currentTestId, anomalies, captures, hits, actions, queue, network, lastOnlineNetwork, autoRun };
}
export interface ReleaseSlice {
  releases: Record<string, Release>;
  activeBuildId: string | null;
  activeExecution: string;
  inactiveWork: Record<string, CampaignWork>;
  assignCampaign: (build: string, execution: string) => void;
  enterRelease: (build: string, execution: string, device: string) => boolean;
}
export function createReleaseSlice(set: SetFn, get: GetFn): ReleaseSlice {
  const tests = seedAndroidTests();
  return { releases: seedReleases(), activeBuildId: null, activeExecution: CAMPAIGN.execution,
    inactiveWork: { [ANDROID_EXECUTION]: { tests, currentTestId: tests[0].id, anomalies: [], captures: [], hits: [], actions: [], queue: [], network: 'wifi', lastOnlineNetwork: 'wifi', autoRun: { status: 'idle', progress: 0, box: 'witbe1', captures: [] } } },
    assignCampaign: (build, execution) => {
      const s = get();
      if (!s.builds.some(b => b.id === build) || !Object.prototype.hasOwnProperty.call(CAMPAIGNS, execution)) return;
      set({ releases: { ...s.releases, [build]: { ...s.releases[build], execution } } });
    },
    enterRelease: (build, execution, device) => {
      const s = get(), artifact = s.builds.find(b => b.id === build), target = s.fleet.find(d => d.id === device);
      if (!isReleaseTarget(artifact, target, execution)) return false;
      const switched = execution !== s.activeExecution;
      const next = switched ? s.inactiveWork[execution] : null;
      if (switched && !next) return false;
      if (s.activeDeviceId !== device) s.setActiveDevice(device);
      if (next) {
        const inactiveWork = { ...s.inactiveWork, [s.activeExecution]: campaignWork(s) };
        delete inactiveWork[execution];
        set({ ...next, inactiveWork, activeExecution: execution, activeBuildId: build, session: newSession(), verdictDraft: null, anomalyDraft: null, mode: 'simple', parallel: [], selectedHitId: null, sessionFilter: 'all' });
      } else if (s.activeBuildId !== build || s.activeDeviceId !== device) set({ activeBuildId: build, verdictDraft: null, anomalyDraft: null });
      return true;
    },
  };
}
