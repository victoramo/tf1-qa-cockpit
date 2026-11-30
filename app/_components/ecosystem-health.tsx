'use client';

import Image from 'next/image';
import { Camera, Cpu, HardDrive, HeartPulse, Lock, MemoryStick, Thermometer, Video, type LucideIcon } from 'lucide-react';
import { useQa } from '@/lib/qa-store';
import type { Capture, EcoService } from '@/lib/qa-types';
import { ServiceBadge, serviceMeta } from '@/components/qa/status';

export function Gauge({ icon: Icon, label, value, unit, warn, crit }: { icon: LucideIcon; label: string; value: number; unit: string; warn: number; crit: number }) {
  const tone = value >= crit ? 'bg-danger' : value >= warn ? 'bg-warning' : 'bg-success';
  const text = value >= crit ? 'Critique' : value >= warn ? 'Surveiller' : 'OK';
  const max = 100;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5"><Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />{label}</span>
        <span className="font-mono">{value}{unit} <span className="text-muted-foreground">· {text}</span></span>
      </div>
      <div className="h-1.5 bg-muted" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
        <div className={`h-full ${tone} transition-all duration-700`} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
      </div>
    </div>
  );
}

export function ServiceTile({ svc }: { svc: EcoService }) {
  const Icon = serviceMeta(svc.status).icon;
  return (
    <div className="flex flex-col gap-1.5 border border-border bg-card p-3 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-medium"><Icon className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />{svc.name}</span>
        <ServiceBadge s={svc.status} />
      </div>
      <p className="text-[0.7rem] text-muted-foreground">{svc.role} · <span className="font-mono">{svc.latency} ms</span></p>
      <p className="text-xs">{svc.detail}</p>
    </div>
  );
}

export default function EcosystemHealth() {
  const ecosystem = useQa((s) => s.ecosystem);
  const health = useQa((s) => s.health);
  const captures = useQa((s) => s.captures);
  const latest = (captures ?? []).slice(0, 5);

  return (
    <section id="ecosysteme" className="scroll-mt-16 space-y-4" aria-labelledby="eco-title">
      <div>
        <p className="eyebrow flex items-center gap-1"><HeartPulse className="h-3 w-3" aria-hidden /> Santé du poste & écosystème</p>
        <h3 id="eco-title" className="text-lg font-light">{(ecosystem ?? []).filter((e: EcoService) => e.status === 'ok').length}/{ecosystem?.length ?? 0} services opérationnels</h3>
      </div>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(ecosystem ?? []).map((svc: EcoService) => <ServiceTile key={svc.id} svc={svc} />)}
        </div>
        <div className="panel space-y-3 p-4 shadow-sm">
          <p className="eyebrow">Poste QA-03 · macOS 14.5</p>
          <Gauge icon={Cpu} label="CPU" value={health?.cpu ?? 0} unit=" %" warn={70} crit={90} />
          <Gauge icon={MemoryStick} label="Mémoire" value={health?.ram ?? 0} unit=" %" warn={75} crit={90} />
          <Gauge icon={HardDrive} label="Disque (captures)" value={health?.disk ?? 0} unit=" %" warn={80} crit={92} />
          <Gauge icon={Thermometer} label="Température" value={health?.temp ?? 0} unit="°C" warn={70} crit={85} />
        </div>
      </div>

      <div className="panel p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="eyebrow">5 dernières captures</p>
          <p className="flex items-center gap-1.5 text-[0.7rem] text-muted-foreground"><Lock className="h-3 w-3" aria-hidden /> Confidentiel · données de test PRÉPROD, stockées sur le poste (purge 7 j) — diffusion interne Groupe TF1 uniquement.</p>
        </div>
        {latest.length === 0 ? (
          <p className="py-6 text-center text-xs text-muted-foreground">Aucune capture pour le moment.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {latest.map((c: Capture) => (
              <figure key={c.id} className="space-y-1.5">
                <div className="relative aspect-video overflow-hidden bg-muted">
                  <Image src={c.image} alt={`Capture : ${c.label}`} fill sizes="(max-width: 1280px) 33vw, 20vw" className="object-cover" />
                  <span className="absolute left-1 top-1 flex items-center gap-1 bg-black/75 px-1.5 py-0.5 text-[0.62rem] text-white">
                    {c.kind === 'video' ? <Video className="h-3 w-3" aria-hidden /> : <Camera className="h-3 w-3" aria-hidden />}{c.kind === 'video' ? 'Vidéo' : 'Image'}
                  </span>
                </div>
                <figcaption className="text-[0.7rem]">
                  <span className="block truncate">{c.label}</span>
                  <span className="font-mono text-muted-foreground">{c.time} · {c.device} · {c.size}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
