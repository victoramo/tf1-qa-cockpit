'use client';

import { memo, useMemo, type DragEvent } from 'react';
import Image from 'next/image';
import { CalendarClock, Clapperboard, Crown, Download, Filter, GripVertical, Play, Shuffle } from 'lucide-react';
import { useQa } from '@/lib/qa-store';
import { AD_FORMATS, CONTENTS, SCHEDULED_FORMATS } from '@/lib/mock-content';
import type { AdFormat, Content, ScheduledFormat } from '@/lib/qa-types';
import { SectionTitle } from './ui';

const qa = useQa.getState;
const SOURCE_TONE: Record<string, string> = {
  Backoffice: 'border-data/40 text-data',
  'Slack #pub-formats': 'border-pub/40 text-pub',
  'Ping PO': 'border-warning/40 text-warning',
};

const ContentCard = memo(function ContentCard({ c, current }: { c: Content; current: boolean }) {
  return (
    <li
      draggable
      onDragStart={(e: DragEvent<HTMLLIElement>) => { e.dataTransfer.setData('application/x-content', c.id); e.dataTransfer.effectAllowed = 'copy'; }}
      title="Glisser sur le miroir pour ouvrir"
      className={`flex cursor-grab gap-2 border p-1.5 transition-colors active:cursor-grabbing ${current ? 'border-info/60 bg-info/10' : 'border-border bg-background hover:bg-accent'}`}
    >
      <div className="relative aspect-video w-[76px] shrink-0 overflow-hidden bg-muted">
        <Image src={c.image} alt={`Visuel du programme ${c.title}`} fill sizes="76px" className="object-cover" />
        <GripVertical className="absolute left-0.5 top-0.5 h-3 w-3 text-white drop-shadow" aria-hidden />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-medium">{c.title}</p>
        <p className="truncate text-[0.62rem] text-muted-foreground">
          {c.channel} · {c.type} · {Math.round(c.duration / 60)} min · {c.geo.length > 5 ? 'Monde' : c.geo.join('/')}
        </p>
        <div className="mt-0.5 flex flex-wrap gap-0.5">
          {c.formats.length ? c.formats.map((f: AdFormat) => (
            <span key={f} className="border border-pub/40 px-1 text-[0.58rem] text-pub">{f}</span>
          )) : <span className="border border-border px-1 text-[0.58rem] text-muted-foreground">Sans pub</span>}
          {c.dl && <span className="inline-flex items-center gap-0.5 border border-border px-1 text-[0.58rem] text-muted-foreground"><Download className="h-2.5 w-2.5" aria-hidden />DL</span>}
          {c.premium && <span className="inline-flex items-center gap-0.5 border border-warning/50 px-1 text-[0.58rem] text-warning"><Crown className="h-2.5 w-2.5" aria-hidden />Premium</span>}
        </div>
      </div>
      <button type="button" className="btn self-center px-1.5" onClick={() => qa().openContent(c.id)} aria-label={`Ouvrir ${c.title} sur la cible`} title="Ouvrir en 1 clic">
        <Play className="h-3 w-3" aria-hidden />
      </button>
    </li>
  );
});

export default function JddTab() {
  const formatFilter = useQa((s) => s.formatFilter);
  const contentId = useQa((s) => s.app.contentId);
  const filter = formatFilter ?? [];
  const list = useMemo(() => CONTENTS.filter((c: Content) => !filter.length || filter.some((f: AdFormat) => c.formats.includes(f))), [filter]);
  const toggle = (f: AdFormat) => qa().setFormatFilter(filter.includes(f) ? filter.filter((x: AdFormat) => x !== f) : [...filter, f]);

  return (
    <>
      <section>
        <SectionTitle icon={Filter} right={filter.length ? <button type="button" className="text-[0.65rem] text-info underline-offset-2 hover:underline" onClick={() => qa().setFormatFilter([])}>Tout afficher</button> : null}>
          Formats pub ({filter.length || 'tous'})
        </SectionTitle>
        <div className="grid grid-cols-4 gap-1" role="group" aria-label="Filtrer les contenus par format pub">
          {AD_FORMATS.map((f: AdFormat) => {
            const on = filter.includes(f);
            return (
              <button key={f} type="button" aria-pressed={on} onClick={() => toggle(f)}
                className={`truncate border px-1 py-1 text-[0.62rem] font-medium transition-colors ${on ? 'border-pub/60 bg-pub/15 text-pub' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'}`}>
                {f}
              </button>
            );
          })}
        </div>
        <button type="button" className="btn mt-2 w-full" onClick={() => qa().openRandomContent()}>
          <Shuffle className="h-3 w-3" aria-hidden />Contenu au hasard{filter.length ? ' (formats filtrés)' : ''}
        </button>
      </section>

      <section>
        <SectionTitle icon={CalendarClock}>Formats programmés</SectionTitle>
        <ul className="space-y-1">
          {SCHEDULED_FORMATS.map((f: ScheduledFormat) => (
            <li key={`${f.when}-${f.program}`} className="flex items-center gap-2 border border-border bg-background px-2 py-1 text-[0.68rem]">
              <span className="w-[74px] shrink-0 font-mono text-muted-foreground">{f.when}</span>
              <span className="min-w-0 flex-1 truncate">{f.program} · <span className="text-pub">{f.format}</span> · {f.advertiser}</span>
              <span className={`shrink-0 border px-1 text-[0.58rem] ${SOURCE_TONE[f.source] ?? 'border-border text-muted-foreground'}`}>{f.source}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <SectionTitle icon={Clapperboard} right={<span className="text-[0.62rem] text-muted-foreground">{list.length}/{CONTENTS.length}</span>}>Jeux de données</SectionTitle>
        <p className="mb-1.5 text-[0.65rem] text-muted-foreground">Ouvrir en 1 clic ou glisser sur le miroir. Sources : Backoffice, Slack #pub-formats, Ping PO.</p>
        {list.length ? (
          <ul className="space-y-1">
            {list.map((c: Content) => <ContentCard key={c.id} c={c} current={c.id === contentId} />)}
          </ul>
        ) : (
          <p className="border border-dashed border-border p-3 text-center text-[0.7rem] text-muted-foreground">Aucun contenu ne porte ces formats.</p>
        )}
      </section>
    </>
  );
}
