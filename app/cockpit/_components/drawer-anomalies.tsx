'use client';

import { useState } from 'react';
import Image from 'next/image';
import {
  AlertOctagon, Bug, Camera, CheckCircle2, CircleDot, Clock, Eye, FileJson, ImageIcon, Info, Loader2, MessageSquare, Paperclip, Plus, Send, Trash2,
  TriangleAlert, Video, X, type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQa, useShallow } from '@/lib/qa-store';
import type { Anomaly, AnomalyStatus, Capture, Evidence, Severity, TestCase } from '@/lib/qa-types';
import type { AnomalyDraft } from '@/lib/store-types';
import { StatusPill, type Tone } from '@/components/qa/status';
import { Kbd, SectionTitle, Segmented } from './ui';

const qa = useQa.getState;
const SEVERITIES: Severity[] = ['Bloquante', 'Critique', 'Majeure', 'Mineure'];
const SEVERITY: Record<Severity, { tone: Tone; icon: LucideIcon }> = {
  Bloquante: { tone: 'danger', icon: AlertOctagon },
  Critique: { tone: 'danger', icon: TriangleAlert },
  Majeure: { tone: 'warning', icon: TriangleAlert },
  Mineure: { tone: 'info', icon: Info },
};
const STATUS: Record<AnomalyStatus, { tone: Tone; icon: LucideIcon }> = {
  Ouverte: { tone: 'danger', icon: CircleDot },
  'En cours': { tone: 'info', icon: Clock },
  Corrigée: { tone: 'success', icon: CheckCircle2 },
};
const EVIDENCE_ICON: Record<Evidence['kind'], LucideIcon> = { image: ImageIcon, video: Video, log: FileJson };

function SeverityPill({ s }: { s: Severity }) {
  const m = SEVERITY[s] ?? SEVERITY.Mineure;
  return <StatusPill tone={m.tone} icon={m.icon} label={s} />;
}

function EvidenceChip({ e, onRemove }: { e: Evidence; onRemove?: () => void }) {
  const Icon = EVIDENCE_ICON[e.kind] ?? Paperclip;
  return (
    <span className="inline-flex items-center gap-1 border border-border bg-background px-1.5 py-0.5 font-mono text-[0.62rem]">
      <Icon className="h-3 w-3 text-muted-foreground" aria-hidden />{e.label}
      {onRemove && <button type="button" onClick={onRemove} aria-label={`Retirer ${e.label}`} className="text-muted-foreground hover:text-danger"><X className="h-3 w-3" aria-hidden /></button>}
    </span>
  );
}

function jsonState(logs: string): boolean {
  try {
    JSON.parse(logs || 'null');
    return true;
  } catch {
    return false;
  }
}

function DraftEditor({ draft, tests }: { draft: AnomalyDraft; tests: TestCase[] }) {
  const [jira, setJira] = useState(true);
  const [slack, setSlack] = useState(true);
  const [snapshot, setPreview] = useState<{ draft: AnomalyDraft; jira: boolean; slack: boolean } | null>(null);
  const preview = snapshot?.draft === draft && snapshot.jira === jira && snapshot.slack === slack ? snapshot : null;
  const [busy, setBusy] = useState(false);
  const update = (patch: Partial<AnomalyDraft>) => { qa().updateAnomalyDraft(patch); setPreview(null); };
  const steps = draft.steps ?? [];
  const validJson = jsonState(draft.logs ?? '');
  const canSend = (draft.title ?? '').trim().length > 3 && (jira || slack);

  const send = async () => {
    if (!preview) return;
    setBusy(true);
    try {
      await qa().submitAnomaly(preview);
    } catch (err) {
      console.error('Création d’anomalie impossible', err);
      toast.error('Envoi de l’anomalie impossible.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 border-2 border-warning/50 bg-background p-2">
      <SectionTitle icon={Bug} right={<StatusPill tone="warning" icon={Clock} label="Brouillon non envoyé" />}>Nouvelle anomalie</SectionTitle>
      <label className="block">
        <span className="eyebrow">Titre</span>
        <input className="field mt-0.5 w-full" value={draft.title} onChange={(e) => update({ title: e.target.value })} />
      </label>
      <div className="flex flex-wrap items-end gap-2">
        <div>
          <span className="eyebrow block">Sévérité</span>
          <Segmented<Severity> label="Sévérité" value={draft.severity} onChange={(v: Severity) => update({ severity: v })} className="mt-0.5"
            options={SEVERITIES.map((v: Severity) => ({ value: v, label: v, icon: SEVERITY[v].icon }))} />
        </div>
        <label>
          <span className="eyebrow block">Test lié</span>
          <select className="field mt-0.5 font-mono" value={draft.testKey} onChange={(e) => update({ testKey: e.target.value })}>
            <option value="">Aucun</option>
            {tests.map((t: TestCase) => <option key={t.id} value={t.key}>{t.key}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <label><span className="eyebrow">Device</span><input className="field mt-0.5 w-full" value={draft.device} onChange={(e) => update({ device: e.target.value })} /></label>
        <label><span className="eyebrow">Build</span><input className="field mt-0.5 w-full font-mono" value={draft.build} onChange={(e) => update({ build: e.target.value })} /></label>
      </div>
      <div>
        <span className="eyebrow">Étapes de reproduction (depuis le fil des gestes)</span>
        <ol className="mt-0.5 space-y-1">
          {steps.map((st: string, i: number) => (
            <li key={i} className="flex items-center gap-1">
              <span className="w-4 text-right font-mono text-[0.65rem] text-muted-foreground">{i + 1}</span>
              <input className="field min-w-0 flex-1" value={st} aria-label={`Étape ${i + 1}`} onChange={(e) => update({ steps: steps.map((x: string, j: number) => (j === i ? e.target.value : x)) })} />
              <button type="button" className="btn-icon h-6 w-6" onClick={() => update({ steps: steps.filter((_: string, j: number) => j !== i) })} aria-label={`Supprimer l’étape ${i + 1}`}><Trash2 className="h-3 w-3" aria-hidden /></button>
            </li>
          ))}
        </ol>
        <button type="button" className="btn mt-1" onClick={() => update({ steps: [...steps, ''] })}><Plus className="h-3 w-3" aria-hidden />Ajouter une étape</button>
      </div>
      <label className="block">
        <span className="flex items-center gap-1.5"><span className="eyebrow">Logs JSON joints</span>
          {validJson ? <StatusPill tone="success" icon={CheckCircle2} label="JSON valide" /> : <StatusPill tone="danger" icon={TriangleAlert} label="JSON invalide" />}</span>
        <textarea className="field mt-0.5 h-28 w-full resize-y font-mono text-[0.65rem]" value={draft.logs} onChange={(e) => update({ logs: e.target.value })} spellCheck={false} />
      </label>
      <div>
        <span className="eyebrow">Preuves</span>
        <div className="mt-0.5 flex flex-wrap items-center gap-1">
          {(draft.evidence ?? []).map((e: Evidence, i: number) => <EvidenceChip key={`${e.label}-${i}`} e={e} onRemove={() => update({ evidence: (draft.evidence ?? []).filter((_: Evidence, j: number) => j !== i) })} />)}
          <button type="button" className="btn" onClick={() => qa().capture('image')}><Camera className="h-3 w-3" aria-hidden />Capture</button>
          <button type="button" className="btn" onClick={() => qa().capture('video')}><Video className="h-3 w-3" aria-hidden />Vidéo 60 s</button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-2">
        <label className="inline-flex items-center gap-1 text-[0.7rem]"><input type="checkbox" checked={jira} onChange={(e) => { setJira(e.target.checked); setPreview(null); }} className="accent-[hsl(var(--info))]" />Jira (projet TFP)</label>
        <label className="inline-flex items-center gap-1 text-[0.7rem]"><input type="checkbox" checked={slack} onChange={(e) => { setSlack(e.target.checked); setPreview(null); }} className="accent-[hsl(var(--info))]" />Slack #qa-tf1plus</label>
      </div>

      {preview && (
        <div className="grid gap-2 sm:grid-cols-2" aria-live="polite">
          {jira && (
            <div className="border border-info/50 p-2">
              <p className="eyebrow mb-1 flex items-center gap-1"><Eye className="h-3 w-3" aria-hidden />Aperçu Jira</p>
              <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-[0.65rem]">
                <dt className="text-muted-foreground">Projet / type</dt><dd>TFP · Bug</dd>
                <dt className="text-muted-foreground">Résumé</dt><dd className="break-words">{draft.title}</dd>
                <dt className="text-muted-foreground">Priorité</dt><dd>{draft.severity}</dd>
                <dt className="text-muted-foreground">Environnement</dt><dd>PRÉPROD · {draft.device} · {draft.build}</dd>
                <dt className="text-muted-foreground">Test Xray</dt><dd className="font-mono">{draft.testKey || '—'}</dd>
                <dt className="text-muted-foreground">Étapes</dt><dd>{steps.filter(Boolean).length}</dd>
                <dt className="text-muted-foreground">Pièces jointes</dt><dd>{(draft.evidence ?? []).length} + logs JSON</dd>
              </dl>
            </div>
          )}
          {slack && (
            <div className="border border-info/50 p-2">
              <p className="eyebrow mb-1 flex items-center gap-1"><MessageSquare className="h-3 w-3" aria-hidden />Aperçu Slack · #qa-tf1plus</p>
              <p className="font-mono text-[0.65rem]">:rotating_light: Nouvelle anomalie <strong>{draft.severity}</strong> — {draft.title}</p>
              <p className="mt-1 text-[0.65rem] text-muted-foreground">{draft.device} · build {draft.build} · {draft.testKey || 'hors plan'} · {(draft.evidence ?? []).length} preuve(s)</p>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-1.5">
        <button type="button" className="btn" onClick={() => qa().discardAnomalyDraft()} disabled={busy}><Trash2 className="h-3 w-3" aria-hidden />Abandonner</button>
        {preview ? (
          <>
            <button type="button" className="btn" onClick={() => setPreview(null)} disabled={busy}>Modifier</button>
            <button type="button" className="btn-primary" onClick={() => void send()} disabled={busy || !canSend}>
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Send className="h-3.5 w-3.5" aria-hidden />}Confirmer l’envoi
            </button>
          </>
        ) : (
          <button type="button" className="btn-primary" onClick={() => setPreview({ draft, jira, slack })} disabled={!canSend}><Eye className="h-3.5 w-3.5" aria-hidden />Aperçu avant envoi</button>
        )}
      </div>
    </div>
  );
}

function AnomalyItem({ a }: { a: Anomaly }) {
  const [open, setOpen] = useState(false);
  const st = STATUS[a.status] ?? STATUS.Ouverte;
  return (
    <li className="border border-border bg-background">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="w-full space-y-1 p-2 text-left hover:bg-accent">
        <span className="flex flex-wrap items-center gap-1">
          <span className="font-mono text-[0.7rem] font-medium">{a.key}</span>
          <SeverityPill s={a.severity} />
          <StatusPill tone={st.tone} icon={st.icon} label={a.status} />
          {a.jira && <span className="border border-border px-1 text-[0.58rem] text-muted-foreground">Jira</span>}
          {a.slack && <span className="border border-border px-1 text-[0.58rem] text-muted-foreground">Slack</span>}
          <span className="ml-auto font-mono text-[0.6rem] text-muted-foreground">{a.created}</span>
        </span>
        <span className="block text-[0.72rem]">{a.title}</span>
        <span className="block truncate text-[0.62rem] text-muted-foreground">{a.device} · {a.build} · {a.testKey} · {a.reporter}</span>
      </button>
      {open && (
        <div className="space-y-1.5 border-t border-border p-2">
          <ol className="list-decimal space-y-0.5 pl-4 text-[0.68rem]">{(a.steps ?? []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ol>
          <pre className="overflow-x-auto border border-border bg-card p-1.5 font-mono text-[0.6rem]">{a.logs}</pre>
          <div className="flex flex-wrap gap-1">{(a.evidence ?? []).map((e: Evidence, i: number) => <EvidenceChip key={`${e.label}-${i}`} e={e} />)}</div>
        </div>
      )}
    </li>
  );
}

/** Onglet Anomalies & Preuves : brouillon pré-rempli, aperçu Jira/Slack avant envoi, anomalies existantes, galerie de captures. */
export default function DrawerAnomalies() {
  const { draft, anomalies, captures, tests } = useQa(useShallow((st) => ({ draft: st.anomalyDraft, anomalies: st.anomalies, captures: st.captures, tests: st.tests })));
  const shots = (captures ?? []).slice(0, 8);
  const attach = (c: Capture) => {
    if (!draft) return;
    const label = `${c.kind === 'video' ? 'clip' : 'capture'}-${c.id}.${c.kind === 'video' ? 'mp4' : 'png'}`;
    if ((draft.evidence ?? []).some((e: Evidence) => e.label === label)) { toast.info('Preuve déjà jointe.'); return; }
    qa().updateAnomalyDraft({ evidence: [...(draft.evidence ?? []), { kind: c.kind, label }] });
  };

  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        {draft ? <DraftEditor draft={draft} tests={tests ?? []} /> : (
          <div className="flex flex-col items-center justify-center gap-2 border border-dashed border-border p-6 text-center">
            <Bug className="h-5 w-5 text-muted-foreground" aria-hidden />
            <p className="text-xs text-muted-foreground">Aucun brouillon. Le brouillon est pré-rempli avec le fil des gestes, les hits non conformes et les dernières captures.</p>
            <button type="button" className="btn-primary" onClick={() => qa().openAnomalyDraft()}><Plus className="h-3.5 w-3.5" aria-hidden />Créer une anomalie<Kbd k="A" /></button>
          </div>
        )}
      </div>
      <div className="min-w-0 space-y-3">
        <section>
          <SectionTitle icon={Bug} right={<span className="text-[0.62rem] text-muted-foreground">{anomalies?.length ?? 0} anomalie(s)</span>}>Anomalies de la campagne</SectionTitle>
          <ul className="space-y-1">{(anomalies ?? []).map((a: Anomaly) => <AnomalyItem key={a.key} a={a} />)}</ul>
        </section>
        <section>
          <SectionTitle icon={Camera} right={<span className="text-[0.62rem] text-muted-foreground">{captures?.length ?? 0} preuve(s)</span>}>Captures & clips</SectionTitle>
          {shots.length ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {shots.map((c: Capture) => (
                <figure key={c.id} className="space-y-1">
                  <div className="relative aspect-video overflow-hidden bg-muted">
                    <Image src={c.image} alt={`Capture : ${c.label}`} fill sizes="(max-width: 1280px) 25vw, 12vw" className="object-cover" />
                    <span className="absolute left-1 top-1 flex items-center gap-1 bg-black/75 px-1 py-0.5 text-[0.58rem] text-white">
                      {c.kind === 'video' ? <Video className="h-2.5 w-2.5" aria-hidden /> : <Camera className="h-2.5 w-2.5" aria-hidden />}{c.kind === 'video' ? 'Vidéo' : 'Image'}
                    </span>
                  </div>
                  <figcaption className="text-[0.6rem]">
                    <span className="block truncate">{c.label}</span>
                    <span className="font-mono text-muted-foreground">{c.time} · {c.size}</span>
                  </figcaption>
                  {draft && <button type="button" className="btn w-full" onClick={() => attach(c)}><Paperclip className="h-3 w-3" aria-hidden />Joindre</button>}
                </figure>
              ))}
            </div>
          ) : <p className="border border-dashed border-border p-3 text-center text-[0.7rem] text-muted-foreground">Aucune capture : utilisez « Capture » sous le miroir.</p>}
        </section>
      </div>
    </div>
  );
}
