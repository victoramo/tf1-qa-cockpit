'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Bot, CheckCircle2, CircleDashed, Code2, Copy, Crosshair, Download, Loader2, Play, Router } from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import HubLauncher from '@/app/_components/hub-launcher';
import { CAMPAIGNS, type Campaign } from '@/lib/releases';
import { EXPECTED_VERSION } from '@/lib/mock-fleet';
import type { FleetDevice, Hit, QaAction, TestCase } from '@/lib/qa-types';
import { StatusPill } from '@/components/qa/status';
import { Bar, SectionTitle, Segmented, copyText, downloadBlob } from './ui';

const qa = useQa.getState;
type Lang = 'wizguard' | 'gherkin';

interface Step {
  id: number;
  label: string;
  locator: string;
  command: string;
  events: string[];
}

const esc = (s: string) => (s ?? '').replace(/'/g, "\\'");
const quoted = (label: string) => /«\s?([^»]+?)\s?»/.exec(label ?? '')?.[1] ?? null;

/** Traduit un geste enregistré en commande Wizguard + localisateur XPath (simulé, conventions TF1+). */
function toCommand(label: string, version: string): { locator: string; command: string } {
  const l = (label ?? '').toLowerCase();
  const title = quoted(label);
  const tap = (xp: string) => ({ locator: xp, command: `await app.tap("${xp}")` });
  if (l.includes('pivot')) return { locator: '—', command: 'await device.rotate()' };
  if (l.includes('hors ligne') && !l.includes('lire')) return { locator: '—', command: "await network.set('offline')" };
  if (l.includes('réseau')) return { locator: '—', command: 'await network.cycle()' };
  if (l.includes('capture') || l.includes('vidéo 60')) return { locator: '—', command: 'await device.screenshot()' };
  if (l.includes('lancer l') && l.includes('app')) return { locator: "//*[@resource-id='tf1:id/splash']", command: `await app.launch({ build: '${version}', env: 'preprod' })` };
  if (l.includes('lire hors ligne')) return tap(`//*[@resource-id='tf1:id/downloads']//*[@text='${esc(title ?? '')}']`);
  if (l.includes('télécharger')) return tap(`//*[@content-desc='Télécharger ${esc(title ?? '')}']`);
  if (l.startsWith('ouvrir «')) return tap(`//*[@resource-id='tf1:id/rail_item'][@content-desc='${esc(title ?? '')}']`);
  if (l.includes('lecture') || l === 'pause') return tap("//*[@resource-id='player:id/play_pause']");
  if (l.includes('passer la pub')) return tap("//*[@resource-id='ad:id/skip_button']");
  if (l.includes('clic pub')) return tap("//*[@resource-id='ad:id/click_through']");
  if (l.includes('◂ tf1+') || l.includes('retour')) return { locator: '—', command: 'await device.back()' };
  if (l.includes('pause ad')) return tap("//*[@resource-id='ad:id/pause_ad_close']");
  if (l.includes('avancer')) return { locator: "//*[@resource-id='player:id/seekbar']", command: `await player.seek('${label.replace(/^.*?(\d+:\d+).*$/, '$1')}')` };
  if (l.includes('paywall') || l.includes('achat')) return tap("//*[@resource-id='tf1:id/paywall_cta']");
  if (l.startsWith('navigation')) return tap(`//*[@resource-id='tf1:id/nav'][@text='${esc(label.split('→')[1]?.trim() ?? '')}']`);
  return tap(`//*[@text='${esc(label)}']`);
}

function buildScript(lang: Lang, steps: Step[], test: TestCase | null, target: string, campaign: Campaign, version: string): string {
  const name = `${test?.key ?? 'TFP-T-000'} — ${test?.title ?? 'Scénario enregistré'}`;
  if (lang === 'gherkin') {
    const lines = [
      `# langue: fr`,
      `# Généré par TF1+ QA Cockpit · ${campaign.plan} · cible ${target}`,
      `Fonctionnalité: ${name}`,
      `  Scénario: Rejeu des gestes enregistrés`,
      `    Étant donné l'app TF1+ ${version} installée en PRÉPROD sur "${target}"`,
    ];
    steps.forEach((s: Step) => {
      lines.push(`    Quand ${s.locator === '—' ? `j'exécute "${s.command.replace('await ', '')}"` : `je touche l'élément "${s.locator}"`}  # ${s.label}`);
      s.events.forEach((e: string) => lines.push(`    Alors le hit "${e}" est émis avec les clés obligatoires`));
    });
    return lines.join('\n');
  }
  const lines = [
    `// Script Wizguard — généré par TF1+ QA Cockpit`,
    `// ${campaign.plan} · ${campaign.execution} · cible ${target}`,
    `import { scenario, expectHit } from '@wizguard/core';`,
    ``,
    `scenario('${esc(name)}', async ({ app, device, player, network }) => {`,
  ];
  steps.forEach((s: Step, i: number) => {
    lines.push(`  // ${i + 1}. ${s.label}`);
    lines.push(`  ${s.command};`);
    s.events.forEach((e: string) => lines.push(`  await expectHit({ event: '${e}', env: 'preprod', requiredKeys: true });`));
  });
  lines.push('});');
  return lines.join('\n');
}

/** Onglet Tests Auto : gestes → script Wizguard (XPath), rejeu sur box Witbe avec captures. */
export default function DrawerAuto() {
  const s = useQa(useShallow((st) => ({ campaign: CAMPAIGNS[st.activeExecution], version: st.builds.find(b => b.id === st.activeBuildId)?.version ?? EXPECTED_VERSION, actions: st.actions, hits: st.hits, autoRun: st.autoRun, fleet: st.fleet, tests: st.tests, currentTestId: st.currentTestId })));
  const [lang, setLang] = useState<Lang>('wizguard');
  const [box, setBox] = useState<string>(s.autoRun?.box ?? 'witbe1');
  const boxes = useMemo(() => (s.fleet ?? []).filter((d: FleetDevice) => d.kind === 'Witbe'), [s.fleet]);
  const target = boxes.find((d: FleetDevice) => d.id === box) ?? boxes[0] ?? null;
  const test = (s.tests ?? []).find((t: TestCase) => t.id === s.currentTestId) ?? null;

  const steps = useMemo<Step[]>(() => {
    const byAction = new Map<number, Set<string>>();
    (s.hits ?? []).forEach((h: Hit) => {
      if (!h.ours || h.source !== 'cockpit') return;
      const set = byAction.get(h.actionId) ?? new Set<string>();
      set.add(h.event);
      byAction.set(h.actionId, set);
    });
    return (s.actions ?? [])
      .filter((a: QaAction) => !/^(Verdict|Lancer le script|Créer une anomalie)/.test(a.label ?? ''))
      .slice(-20)
      .map((a: QaAction) => ({ id: a.id, label: a.label, ...toCommand(a.label, s.version), events: [...(byAction.get(a.id) ?? [])].slice(0, 4) }));
  }, [s.actions, s.hits, s.version]);

  const script = useMemo(() => buildScript(lang, steps, test, target?.name ?? 'Witbe', s.campaign, s.version), [lang, steps, test, target?.name, s.campaign, s.version]);
  const run = s.autoRun;
  const running = run?.status === 'running';
  const offline = target?.status === 'hors_ligne';
  const runBox = boxes.find((d: FleetDevice) => d.id === run?.box);

  return (
    <div className="grid gap-3 p-3 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <section className="min-w-0">
        <div className="mb-2"><HubLauncher/></div>
        <SectionTitle icon={Code2} right={
          <>
            <Segmented<Lang> label="Format du script" value={lang} onChange={setLang} options={[{ value: 'wizguard', label: 'Wizguard (JS)' }, { value: 'gherkin', label: 'Gherkin' }]} />
            <button type="button" className="btn" onClick={() => void copyText(script, 'Script copié.')}><Copy className="h-3 w-3" aria-hidden />Copier</button>
            <button type="button" className="btn" onClick={() => downloadBlob(script, `${test?.key ?? 'scenario'}.${lang === 'gherkin' ? 'feature' : 'wiz.js'}`)}><Download className="h-3 w-3" aria-hidden />Télécharger</button>
          </>
        }>Script généré depuis les gestes</SectionTitle>
        <pre className="min-h-[10rem] overflow-x-auto border border-border bg-background p-2 font-mono text-[0.65rem] leading-relaxed">{steps.length ? script : '// Aucun geste enregistré : interagissez avec le miroir, chaque geste devient une étape du script.'}</pre>
      </section>

      <div className="min-w-0 space-y-3">
        <section>
          <SectionTitle icon={Crosshair} right={<span className="text-[0.62rem] text-muted-foreground">{steps.length} étape(s)</span>}>Localisateurs XPath (Wizguard)</SectionTitle>
          {steps.length ? (
            <ol className="space-y-0.5">
              {steps.map((st: Step, i: number) => (
                <li key={st.id} className="grid grid-cols-[1.2rem_minmax(0,1fr)_auto] items-center gap-1 border-b border-border py-0.5">
                  <span className="text-right font-mono text-[0.6rem] text-muted-foreground">{i + 1}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[0.68rem]">{st.label}</span>
                    <span className="block truncate font-mono text-[0.6rem] text-data">{st.locator === '—' ? st.command.replace('await ', '') : st.locator}</span>
                  </span>
                  <button type="button" className="btn-icon h-5 w-5" onClick={() => void copyText(st.locator === '—' ? st.command : st.locator, 'Localisateur copié.')} aria-label={`Copier le localisateur de l’étape ${i + 1}`}>
                    <Copy className="h-3 w-3" aria-hidden />
                  </button>
                </li>
              ))}
            </ol>
          ) : <p className="border border-dashed border-border p-3 text-center text-[0.7rem] text-muted-foreground">Aucune étape pour l’instant.</p>}
        </section>

        <section className="border border-border bg-background p-2">
          <SectionTitle icon={Router}>Rejeu sur box Witbe</SectionTitle>
          <div className="flex flex-wrap items-center gap-1.5">
            <select aria-label="Box Witbe" className="field" value={box} onChange={(e) => setBox(e.target.value)} disabled={running}>
              {boxes.map((d: FleetDevice) => <option key={d.id} value={d.id} disabled={d.status === 'hors_ligne'}>{d.name}{d.status === 'hors_ligne' ? ' (hors ligne)' : ''}</option>)}
            </select>
            <button type="button" className="btn-primary" disabled={running || offline || !steps.length || !target} onClick={() => target && qa().startAutoRun(target.id)}>
              {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Play className="h-3.5 w-3.5" aria-hidden />}Lancer sur Witbe
            </button>
            {run?.status === 'idle' && <StatusPill tone="muted" icon={CircleDashed} label="Prêt" />}
            {running && <StatusPill tone="info" icon={Loader2} spin label={`En cours · ${Math.round(run?.progress ?? 0)} %`} />}
            {run?.status === 'done' && <StatusPill tone="success" icon={CheckCircle2} label={`Terminé · ${runBox?.short ?? run?.box}`} />}
          </div>
          {!steps.length && <p className="mt-1 text-[0.62rem] text-muted-foreground">Enregistrez au moins un geste pour lancer le rejeu.</p>}
          {run?.status !== 'idle' && <Bar value={run?.progress ?? 0} tone={run?.status === 'done' ? 'success' : 'info'} className="mt-2" />}
          {(run?.captures ?? []).length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(run?.captures ?? []).map((src: string, i: number) => (
                <figure key={`${src}-${i}`} className="space-y-0.5">
                  <div className="relative aspect-video overflow-hidden bg-muted">
                    <Image src={src} alt={`Capture Witbe, étape ${i + 1}`} fill sizes="(max-width: 1280px) 25vw, 10vw" className="object-cover" />
                  </div>
                  <figcaption className="flex items-center gap-1 text-[0.58rem] text-muted-foreground"><Bot className="h-2.5 w-2.5" aria-hidden />Étape {i + 1} · {runBox?.short ?? 'Witbe'}</figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
