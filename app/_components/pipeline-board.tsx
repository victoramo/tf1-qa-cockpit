'use client';

import { memo, useMemo, useState, type DragEvent } from 'react';
import { GitBranch, GripVertical } from 'lucide-react';
import { useQa } from '@/lib/qa-store';
import { PIPELINE_COLUMNS, BUILD_STATUS_LABEL } from '@/lib/mock-fleet';
import type { Build, BuildStatus, Platform } from '@/lib/qa-types';
import { buildMeta, TONE_CLASS } from '@/components/qa/status';

import ReleaseSheet from './release-sheet';
import InstallSheet from './install-sheet';

const MIME = 'application/x-build';
const PLATFORMS: { v: Platform | 'tous'; label: string }[] = [
  { v: 'tous', label: 'Toutes' }, { v: 'mobile', label: 'Mobile' }, { v: 'web', label: 'Web' }, { v: 'tv', label: 'IPTV / TV' },
];

const BuildCard = memo(function BuildCard({ build, onMove, onOpen, onInstall }: { build: Build; onInstall: (id: string) => void; onOpen: (id: string) => void; onMove: (id: string, to: BuildStatus) => void }) {
  return (
    <li draggable onDragStart={(e: DragEvent<HTMLLIElement>) => { e.dataTransfer.setData(MIME, build.id); e.dataTransfer.effectAllowed = 'move'; }}
      className="group cursor-grab border border-border bg-card p-2 text-xs shadow-sm transition-shadow hover:shadow-md active:cursor-grabbing">
      <div className="flex items-start gap-1.5">
        <GripVertical className="mt-0.5 h-3 w-3 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <button type="button" id={'release-' + build.id} data-testid={'release-' + build.id} aria-haspopup="dialog" aria-label={`Fiche release ${build.target} ${build.version} #${build.number}`} onClick={() => onOpen(build.id)} className="flex w-full items-center justify-between gap-1 text-left hover:text-info">
            <span className="font-mono font-medium">{build.version}</span>
            <span className="font-mono text-[0.65rem] text-muted-foreground">#{build.number}</span>
          </button>
          <p className="text-[0.7rem] text-muted-foreground">{build.target} · {build.channel} · {build.env}</p>
          <p className="mt-1 text-[0.7rem] leading-snug">{build.note}</p>
          <button type="button" aria-haspopup="dialog" id={'install-' + build.id} data-testid={'install-' + build.id} className="btn mt-2" onClick={() => onInstall(build.id)}>Installer</button>
          {build.progress !== null && (
            <div className="mt-1.5 h-1 bg-muted" aria-label={`Progression ${build.progress} %`}><div className="h-full bg-info transition-all" style={{ width: `${build.progress}%` }} /></div>
          )}
          <div className="mt-1.5 flex items-center justify-between gap-1">
            <span className="font-mono text-[0.62rem] text-muted-foreground">{build.date} · {build.size}</span>
            <label className="sr-only" htmlFor={`mv-${build.id}`}>Déplacer {build.version} {build.target}</label>
            <select id={`mv-${build.id}`} value={build.status} onChange={(e) => onMove(build.id, e.target.value as BuildStatus)}
              className="border border-input bg-background px-1 py-0.5 text-[0.62rem] text-foreground">
              {PIPELINE_COLUMNS.map((c) => <option key={c.status} value={c.status}>{BUILD_STATUS_LABEL[c.status]}</option>)}
            </select>
          </div>
        </div>
      </div>
    </li>
  );
});

export default function PipelineBoard() {
  const builds = useQa((s) => s.builds);
  const moveBuild = useQa((s) => s.moveBuild);
  const [platform, setPlatform] = useState<Platform | 'tous'>('tous');
  const [releaseId, showRelease] = useState<string | null>(null);
  const [installId, showInstall] = useState<string | null>(null);
  const installing = builds.find(b => b.id === installId);
  const selected = builds.find(b => b.id === releaseId);
  const [over, setOver] = useState<BuildStatus | null>(null);

  const byColumn = useMemo(() => {
    const map: Record<BuildStatus, Build[]> = { en_cours: [], livre: [], en_test: [], bloque: [], go_prod: [], no_go: [] };
    (builds ?? []).forEach((b: Build) => { if (platform === 'tous' || b.platform === platform) map[b.status]?.push(b); });
    return map;
  }, [builds, platform]);

  const onDrop = (e: DragEvent<HTMLDivElement>, to: BuildStatus) => {
    e.preventDefault();
    setOver(null);
    const id = e.dataTransfer.getData(MIME);
    if (id) moveBuild(id, to);
  };

  return (
    <section id="pipeline" className="scroll-mt-16 space-y-4" aria-labelledby="pipeline-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow flex items-center gap-1"><GitBranch className="h-3 w-3" aria-hidden /> Pipeline builds PRÉPROD</p>
          <h3 id="pipeline-title" className="text-lg font-light">En cours → Livré → En test → Bloqué → Go prod / No go</h3>
          <p className="text-xs text-muted-foreground">Glissez-déposez une carte (ou utilisez son sélecteur) pour changer son statut.</p>
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Plateforme">
          {PLATFORMS.map((p) => (
            <button key={p.v} type="button" aria-pressed={platform === p.v} onClick={() => setPlatform(p.v)}
              className={`border px-2 py-1 text-xs ${platform === p.v ? 'border-primary bg-primary/15' : 'border-border text-muted-foreground hover:bg-accent'}`}>{p.label}</button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {PIPELINE_COLUMNS.map((col) => {
          const list = byColumn[col.status] ?? [];
          const meta = buildMeta(col.status);
          const Icon = meta.icon;
          return (
            <div key={col.status} onDragOver={(e: DragEvent<HTMLDivElement>) => { e.preventDefault(); if (over !== col.status) setOver(col.status); }}
              onDragLeave={() => setOver(null)} onDrop={(e: DragEvent<HTMLDivElement>) => onDrop(e, col.status)}
              className={`flex min-h-[180px] flex-col border bg-muted/40 transition-colors ${over === col.status ? 'border-primary bg-primary/10' : 'border-border'}`}
              aria-label={`Colonne ${col.label}`}>
              <div className={`flex items-center justify-between border-b px-2 py-1.5 ${TONE_CLASS[meta.tone]}`}>
                <span className="flex items-center gap-1.5 text-xs font-medium"><Icon className="h-3.5 w-3.5" aria-hidden />{col.label}</span>
                <span className="font-mono text-xs">{list.length}</span>
              </div>
              <ul className="flex flex-1 flex-col gap-2 p-2">
                {list.length === 0 && <li className="py-6 text-center text-[0.7rem] text-muted-foreground">Déposez un build ici</li>}
                {list.map((b: Build) => <BuildCard key={b.id} build={b} onMove={moveBuild} onOpen={showRelease} onInstall={showInstall} />)}
              </ul>
            </div>
          );
        })}
      </div>
      {installing && <InstallSheet key={installing.id} build={installing} close={() => showInstall(null)} />}
      {selected && <ReleaseSheet key={selected.id} build={selected} close={() => showRelease(null)} />}
      <p className="sr-only" aria-live="polite">{(builds ?? []).filter((b: Build) => b.status === 'bloque').length} build(s) bloqué(s)</p>
    </section>
  );
}
