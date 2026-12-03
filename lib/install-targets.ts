import type { Build, FleetDevice } from './qa-types';
import type { InstallJob } from './store-types';

export const compatible = (d: FleetDevice, b: Build) => d.buildTarget === b.target && d.channel === b.channel;
export const installRecord = (b: Build) => 'Install ' + b.version + ' (#' + b.number + ')';
export function installStage(d: FleetDevice, b: Build, job?: InstallJob): string {
  if (job && job.buildId !== b.id) return 'Autre installation en cours';
  if (job) return (job.progress < 60 ? 'Téléchargement' : 'Installation') + ' · ' + job.progress + ' %';
  if (d.installedBuild === b.version && d.history.find(h => h.what.startsWith('Install '))?.what === installRecord(b)) return 'Prêt à tester';
  return d.status === 'hors_ligne' ? 'Hors ligne' : 'Disponible pour installation';
}
