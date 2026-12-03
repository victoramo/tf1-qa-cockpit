'use client';

import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { CheckCircle2, Download, Eye, FileDown, FileText, Hourglass, Loader2, Mail, Send, ShieldAlert, TriangleAlert, XCircle, type LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import { useQa, useShallow } from '@/lib/qa-store';
import { qaApi } from '@/lib/qa-api';
import { CAMPAIGNS, type Campaign } from '@/lib/releases';
import { nowStamp } from '@/lib/store-core';
import type { Anomaly, Hit, TestCase, Verdict } from '@/lib/qa-types';
import { StatusPill, type Tone } from '@/components/qa/status';
import { SectionTitle, Segmented, downloadBlob } from './ui';

const VLABEL: Record<Verdict, string> = { PASS: 'PASS', FAIL: 'FAIL', BLOQUE: 'Bloqué', A_FAIRE: 'À faire' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
type Format = 'md' | 'pdf';
interface Sections { tests: boolean; anomalies: boolean; evidence: boolean }
interface Reco { label: string; tone: Tone; icon: LucideIcon; reason: string }

function recommend(tests: TestCase[], anomalies: Anomaly[]): Reco {
  const blocking = anomalies.filter((a: Anomaly) => a.status !== 'Corrigée' && (a.severity === 'Bloquante' || a.severity === 'Critique'));
  const todo = tests.filter((t: TestCase) => t.verdict === 'A_FAIRE').length;
  const ko = tests.filter((t: TestCase) => t.verdict === 'FAIL' || t.verdict === 'BLOQUE').length;
  if (blocking.length) return { label: 'No go', tone: 'danger', icon: XCircle, reason: `${blocking.length} anomalie(s) bloquante(s) ou critique(s) ouverte(s) : ${blocking.map((a: Anomaly) => a.key).join(', ')}` };
  if (todo) return { label: 'Campagne en cours', tone: 'info', icon: Hourglass, reason: `${todo} test(s) restant(s) à exécuter` };
  if (ko) return { label: 'Go sous réserve', tone: 'warning', icon: TriangleAlert, reason: `${ko} test(s) en échec ou bloqué(s) sans anomalie critique` };
  return { label: 'Go', tone: 'success', icon: CheckCircle2, reason: 'Tous les tests sont passés.' };
}

function buildMarkdown(campaign: Campaign, build: string, env: string, tests: TestCase[], anomalies: Anomaly[], stats: { captures: number; hits: number; nonConform: number }, sections: Sections, stamp: string): string {
  const count = (v: Verdict) => tests.filter((t: TestCase) => t.verdict === v).length;
  const executed = tests.length - count('A_FAIRE');
  const reco = recommend(tests, anomalies);
  const open = anomalies.filter((a: Anomaly) => a.status !== 'Corrigée');
  const out: string[] = [
    `# Rapport QA — ${campaign.name}`,
    `Campagne ${campaign.plan} · exécution ${campaign.execution} · ${campaign.tool} · ${campaign.sprint}`,
    `Build testé : ${build} · environnement ${env} · généré le ${stamp || '(à l’export)'}`,
    '',
    '## Synthèse',
    `- Recommandation : **${reco.label}** — ${reco.reason}`,
    `- Exécutés : ${executed}/${tests.length} (${tests.length ? Math.round((executed / tests.length) * 100) : 0} %)`,
    `- PASS ${count('PASS')} · FAIL ${count('FAIL')} · Bloqué ${count('BLOQUE')} · À faire ${count('A_FAIRE')}`,
    `- Taux de réussite : ${executed ? Math.round((count('PASS') / executed) * 100) : 0} % des tests exécutés`,
    `- Anomalies ouvertes : ${open.length} sur ${anomalies.length}`,
  ];
  if (sections.tests) {
    out.push('', '## Détail des tests', '| Clé | Titre | Domaine | Verdict | Anomalie |', '|---|---|---|---|---|');
    tests.forEach((t: TestCase) => out.push(`| ${t.key} | ${t.title} | ${t.domain} | ${VLABEL[t.verdict]} | ${t.anomaly ?? '—'} |`));
  }
  if (sections.anomalies) {
    out.push('', '## Anomalies');
    anomalies.forEach((a: Anomaly) => out.push(`- **${a.key}** (${a.severity} · ${a.status}) — ${a.title} — ${a.device} · ${a.build}`));
  }
  if (sections.evidence) {
    out.push('', '## Preuves & audit des hits', `- ${stats.captures} capture(s) / clip(s) disponibles sur le poste QA-03`, `- ${stats.hits} hit(s) capturé(s) pendant la session, dont ${stats.nonConform} non conforme(s)`);
  }
  return out.join('\n');
}

const pdfSafe = (s: string) => s.replace(/[—–]/g, '-').replace(/[’‘]/g, "'").replace(/…/g, '...').replace(/→/g, '->').replace(/≠/g, '!=');

async function exportPdf(md: string): Promise<Blob> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 40;
  let y = M + 6;
  doc.setFillColor(0, 79, 255);
  doc.rect(0, 0, W, 6, 'F');
  const write = (text: string, size: number, bold: boolean, mono = false, blue = false) => {
    doc.setFont(mono ? 'courier' : 'helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    if (blue) doc.setTextColor(0, 79, 255); else doc.setTextColor(20, 24, 38);
    (doc.splitTextToSize(pdfSafe(text), W - 2 * M) as string[]).forEach((part: string) => {
      if (y > H - M) { doc.addPage(); y = M; }
      doc.text(part, M, y);
      y += size * 1.35;
    });
  };
  (md ?? '').split('\n').forEach((raw: string) => {
    const clean = raw.replace(/\*\*/g, '');
    if (raw.startsWith('# ')) { write(clean.slice(2), 15, true); y += 4; }
    else if (raw.startsWith('## ')) { y += 6; write(clean.slice(3), 12, true, false, true); }
    else if (raw.startsWith('|')) { if (!/^\|\s*-/.test(raw)) write(clean.split('|').map((c: string) => c.trim()).filter(Boolean).join('  ·  '), 8, false, true); }
    else if (!raw.trim()) y += 6;
    else write(clean, 10, false);
  });
  return doc.output('blob');
}

function inline(text: string): ReactNode[] {
  return (text ?? '').split('**').map((part: string, i: number) => (i % 2 ? <strong key={i} className="font-medium">{part}</strong> : <Fragment key={i}>{part}</Fragment>));
}

function renderMd(md: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const lines = (md ?? '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i] ?? '';
    if (l.startsWith('|')) {
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? '').startsWith('|')) {
        if (!/^\|\s*-/.test(lines[i] ?? '')) rows.push((lines[i] ?? '').split('|').slice(1, -1).map((c: string) => c.trim()));
        i++;
      }
      i--;
      const [head, ...body] = rows;
      nodes.push(
        <table key={`t${i}`} className="my-1 w-full border-collapse text-[0.65rem]">
          <thead><tr>{(head ?? []).map((c: string) => <th key={c} className="border-b border-border py-0.5 pr-2 text-left font-medium text-muted-foreground">{c}</th>)}</tr></thead>
          <tbody>{body.map((r: string[], ri: number) => <tr key={ri} className="border-b border-border">{r.map((c: string, ci: number) => <td key={ci} className={`py-0.5 pr-2 ${ci === 0 ? 'font-mono' : ''}`}>{c}</td>)}</tr>)}</tbody>
        </table>,
      );
    } else if (l.startsWith('# ')) nodes.push(<h4 key={i} className="text-sm font-medium">{l.slice(2)}</h4>);
    else if (l.startsWith('## ')) nodes.push(<h5 key={i} className="mt-2 text-xs font-medium text-info">{l.slice(3)}</h5>);
    else if (l.startsWith('- ')) nodes.push(<p key={i} className="pl-3 text-[0.7rem] -indent-2">• {inline(l.slice(2))}</p>);
    else if (l.trim()) nodes.push(<p key={i} className="text-[0.68rem] text-muted-foreground">{inline(l)}</p>);
  }
  return nodes;
}

/** Onglet Rapport PO : aperçu, export MD / PDF, partage avec aperçu avant envoi. */
export default function DrawerReport() {
  const s = useQa(useShallow((st) => ({
    execution: st.activeExecution, env: st.env, build: st.fleet.find(d => d.id === st.activeDeviceId)?.installedBuild ?? 'Aucun build',
    tests: st.tests, anomalies: st.anomalies, captures: st.captures.length, hits: st.hits.length,
    nonConform: st.hits.reduce((n: number, h: Hit) => n + (h.ours && ((h.missing?.length ?? 0) > 0 || h.envWarn) ? 1 : 0), 0),
  })));
  const [sections, setSections] = useState<Sections>({ tests: true, anomalies: true, evidence: true });
  const [view, setView] = useState<'rendu' | 'md'>('rendu');
  const [stamp, setStamp] = useState('');
  const [format, setFormat] = useState<Format>('pdf');
  const [recipients, setRecipients] = useState('po.tf1plus@tf1.fr, product.data@tf1.fr');
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState<null | 'pdf' | 'send'>(null);
  const campaign = CAMPAIGNS[s.execution];
  const tests = s.tests;
  const anomalies = s.anomalies;
  const stats = useMemo(() => ({ captures: s.captures, hits: s.hits, nonConform: s.nonConform }), [s.captures, s.hits, s.nonConform]);
  const md = useMemo(() => buildMarkdown(campaign, s.build, s.env, tests, anomalies, stats, sections, stamp), [campaign, s.build, s.env, tests, anomalies, stats, sections, stamp]);
  const reco = useMemo(() => recommend(tests, anomalies), [tests, anomalies]);
  const list = recipients.split(/[,;\s]+/).map((x: string) => x.trim()).filter(Boolean);
  const invalid = list.filter((x: string) => !EMAIL.test(x));
  const filename = `rapport-qa-${campaign.execution}.${format}`;
  const freshMd = () => { const st = nowStamp(); setStamp(st); return buildMarkdown(campaign, s.build, s.env, tests, anomalies, stats, sections, st); };

  const downloadMd = () => downloadBlob(freshMd(), `rapport-qa-${campaign.execution}.md`, 'text/markdown;charset=utf-8');
  const downloadPdf = async () => {
    setBusy('pdf');
    try {
      downloadBlob(await exportPdf(freshMd()), `rapport-qa-${campaign.execution}.pdf`);
    } catch (err) {
      console.error('Export PDF impossible', err);
      toast.error('Export PDF impossible.');
    } finally {
      setBusy(null);
    }
  };
  const send = async () => {
    setBusy('send');
    try {
      freshMd();
      const res = await qaApi.reports.share(format, list);
      if (!res?.ok) throw new Error('share failed');
      toast.success(`Rapport (${format.toUpperCase()}) envoyé à ${list.length} destinataire(s).`);
      setPreview(false);
    } catch (err) {
      console.error('Partage du rapport impossible', err);
      toast.error('Partage du rapport impossible.');
    } finally {
      setBusy(null);
    }
  };
  const toggle = (k: keyof Sections) => setSections((p: Sections) => ({ ...p, [k]: !p[k] }));

  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className="min-w-0">
        <SectionTitle icon={FileText} right={<Segmented<'rendu' | 'md'> label="Vue de l’aperçu" value={view} onChange={setView} options={[{ value: 'rendu', label: 'Rendu' }, { value: 'md', label: 'Markdown' }]} />}>Aperçu du rapport</SectionTitle>
        <div className="mb-1.5 flex flex-wrap items-center gap-3 text-[0.7rem]">
          {([['tests', 'Détail des tests'], ['anomalies', 'Anomalies'], ['evidence', 'Preuves & audit']] as [keyof Sections, string][]).map(([k, label]: [keyof Sections, string]) => (
            <label key={k} className="inline-flex items-center gap-1"><input type="checkbox" checked={sections[k]} onChange={() => toggle(k)} className="accent-[hsl(var(--info))]" />{label}</label>
          ))}
        </div>
        <div className="border border-border bg-background p-3">
          {view === 'md' ? <pre className="overflow-x-auto whitespace-pre-wrap font-mono text-[0.65rem]">{md}</pre> : <div className="space-y-0.5">{renderMd(md)}</div>}
        </div>
      </section>

      <div className="min-w-0 space-y-3">
        <section className="border border-border bg-background p-2">
          <SectionTitle icon={ShieldAlert}>Recommandation</SectionTitle>
          <StatusPill tone={reco.tone} icon={reco.icon} label={reco.label} />
          <p className="mt-1 text-[0.68rem] text-muted-foreground">{reco.reason}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button type="button" className="btn" onClick={downloadMd}><Download className="h-3 w-3" aria-hidden />Télécharger .md</button>
            <button type="button" className="btn" onClick={() => void downloadPdf()} disabled={busy === 'pdf'}>
              {busy === 'pdf' ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <FileDown className="h-3 w-3" aria-hidden />}Télécharger .pdf
            </button>
          </div>
        </section>

        <section className="border border-border bg-background p-2">
          <SectionTitle icon={Mail}>Partager au PO</SectionTitle>
          <label className="block">
            <span className="eyebrow">Destinataires</span>
            <input className="field mt-0.5 w-full font-mono" value={recipients} onChange={(e) => { setRecipients(e.target.value); setPreview(false); }} />
          </label>
          {invalid.length > 0 && <p className="mt-1"><StatusPill tone="danger" icon={TriangleAlert} label={`Adresse(s) invalide(s) : ${invalid.join(', ')}`} /></p>}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <Segmented<Format> label="Format joint" value={format} onChange={(f: Format) => { setFormat(f); setPreview(false); }} options={[{ value: 'pdf', label: 'PDF' }, { value: 'md', label: 'Markdown' }]} />
            {!preview && <button type="button" className="btn-primary ml-auto" disabled={!list.length || invalid.length > 0} onClick={() => setPreview(true)}><Eye className="h-3.5 w-3.5" aria-hidden />Aperçu avant envoi</button>}
          </div>
          {preview && (
            <div className="mt-2 space-y-1.5 border border-info/50 p-2" aria-live="polite">
              <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 gap-y-0.5 text-[0.65rem]">
                <dt className="text-muted-foreground">Objet</dt><dd>[QA TF1+] {campaign.execution} — {reco.label}</dd>
                <dt className="text-muted-foreground">À</dt><dd className="break-all font-mono">{list.join(', ')}</dd>
                <dt className="text-muted-foreground">Pièce jointe</dt><dd className="font-mono">{filename}</dd>
                <dt className="text-muted-foreground">Sections</dt><dd>Synthèse{sections.tests ? ', tests' : ''}{sections.anomalies ? ', anomalies' : ''}{sections.evidence ? ', preuves' : ''}</dd>
              </dl>
              <div className="flex justify-end gap-1.5">
                <button type="button" className="btn" onClick={() => setPreview(false)} disabled={busy === 'send'}>Modifier</button>
                <button type="button" className="btn-primary" onClick={() => void send()} disabled={busy === 'send'}>
                  {busy === 'send' ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Send className="h-3.5 w-3.5" aria-hidden />}Confirmer l’envoi
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
