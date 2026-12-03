'use client';

import { useMemo, useState, type KeyboardEvent } from 'react';
import QaAssistant from './qa-assistant';
import { useRouter } from 'next/navigation';
import {
  BookOpen, Bug, Camera, ClipboardList, Database, Eraser, FileText, Gauge, Keyboard, MonitorPlay, Pause, RefreshCcw,
  RotateCw, Server, Shuffle, Smartphone, Terminal, Tv, Wifi, WifiOff, X, CheckSquare, Globe2, type LucideIcon,
} from 'lucide-react';
import { useQa } from '@/lib/qa-store';
import { KB_ARTICLES } from '@/lib/mock-content';
import type { FleetDevice, KbArticle } from '@/lib/qa-types';
import type { QaState } from '@/lib/store-types';

type Group = 'Commandes' | 'Devices' | 'Environnement' | 'Base de connaissances';
interface Item { id: string; group: Group; label: string; hint: string; icon: LucideIcon; run?: (s: QaState) => void; kb?: KbArticle; cockpit?: boolean }

const SHORTCUTS: [string, string][] = [
  ['Ctrl + K', 'Barre de commande (devices, env, commandes, base de connaissances)'],
  ['R', 'Pivoter le device (portrait / paysage)'],
  ['N', 'Cycle réseau Wi-Fi → 4G → 3G → Hors ligne'],
  ['O', 'Basculer hors ligne / en ligne'],
  ['Espace', 'Lecture / pause du lecteur'],
  ['Échap', 'Retour, quitter la pub ou le site annonceur, fermer un panneau'],
  ['A', 'Nouvelle anomalie (tiroir Anomalies & preuves)'],
  ['V', 'Préparer un verdict (confirmation obligatoire)'],
  ['C', 'Vider les hits'],
  ['P', 'Pause / reprise de la capture des hits'],
  ['1 / 2 / 3', 'Filtre hits : Tous / Data / Pub'],
  ['← ↑ → ↓ · Entrée', 'Télécommande virtuelle (cible TV)'],
  ['?', 'Afficher cette aide'],
];

const COMMANDS: Item[] = [
  { id: 'go-a', group: 'Commandes', label: 'Aller au Dashboard global (Vue A)', hint: 'navigation accueil', icon: Gauge },
  { id: 'go-b', group: 'Commandes', label: 'Aller au Cockpit (Vue B)', hint: 'navigation travail', icon: MonitorPlay },
  { id: 'cold', group: 'Commandes', label: 'Relancer l’app (cold start)', hint: 'lancement froid', icon: RefreshCcw, run: (s) => s.launchApp(true), cockpit: true },
  { id: 'random', group: 'Commandes', label: 'Ouvrir un contenu au hasard', hint: 'jdd aléatoire', icon: Shuffle, run: (s) => s.openRandomContent(), cockpit: true },
  { id: 'rotate', group: 'Commandes', label: 'Pivoter le device', hint: 'orientation R', icon: RotateCw, run: (s) => s.rotate(), cockpit: true },
  { id: 'net', group: 'Commandes', label: 'Cycle réseau', hint: 'wifi 4g 3g N', icon: Wifi, run: (s) => s.cycleNetwork(), cockpit: true },
  { id: 'offline', group: 'Commandes', label: 'Basculer hors ligne', hint: 'offline O file d’attente', icon: WifiOff, run: (s) => s.toggleOffline(), cockpit: true },
  { id: 'anomaly', group: 'Commandes', label: 'Nouvelle anomalie', hint: 'bug jira A', icon: Bug, run: (s) => s.openAnomalyDraft(), cockpit: true },
  { id: 'verdict', group: 'Commandes', label: 'Préparer le verdict du test courant', hint: 'xray V', icon: CheckSquare, run: (s) => s.openVerdict(), cockpit: true },
  { id: 'capture', group: 'Commandes', label: 'Capture d’écran', hint: 'preuve image', icon: Camera, run: (s) => s.capture('image'), cockpit: true },
  { id: 'clear', group: 'Commandes', label: 'Vider les hits', hint: 'clear C', icon: Eraser, run: (s) => s.clearHits(), cockpit: true },
  { id: 'pause', group: 'Commandes', label: 'Pause / reprise capture', hint: 'P', icon: Pause, run: (s) => s.togglePauseCapture(), cockpit: true },
  { id: 'jdd', group: 'Commandes', label: 'Préparer les JDD / comptes', hint: 'reset lundi tars', icon: Database, run: (s) => s.startJdd() },
  { id: 'reset', group: 'Commandes', label: 'Simuler le reset PRÉPROD du lundi', hint: 'reset comptes', icon: RefreshCcw, run: (s) => s.simulateReset() },
  { id: 'plan', group: 'Commandes', label: 'Ouvrir le plan de test', hint: 'xray wiztower', icon: ClipboardList, run: (s) => s.openDrawer('plan'), cockpit: true },
  { id: 'report', group: 'Commandes', label: 'Ouvrir le rapport PO', hint: 'export md pdf', icon: FileText, run: (s) => s.openDrawer('rapport'), cockpit: true },
  { id: 'dump-web', group: 'Commandes', label: 'Dump Live Web (on / off)', hint: 'tms live', icon: Terminal, run: (s) => s.toggleDump('web'), cockpit: true },
  { id: 'dump-tv', group: 'Commandes', label: 'Dump Live TV (on / off)', hint: 'tms live iptv', icon: Tv, run: (s) => s.toggleDump('tv'), cockpit: true },
  { id: 'env-pre', group: 'Environnement', label: 'Environnement → PRÉPROD', hint: 'preprod recette', icon: Server, run: (s) => s.setEnv('PREPROD') },
  { id: 'env-prod', group: 'Environnement', label: 'Environnement → PROD', hint: 'production', icon: Globe2, run: (s) => s.setEnv('PROD') },
];

function HelpPanel() {
  return (
    <div className="grid gap-1 p-4 sm:grid-cols-2">
      {SHORTCUTS.map(([k, label]) => (
        <div key={k} className="flex items-center gap-3 border-b border-border/60 py-1.5 text-xs">
          <span className="w-28 shrink-0 font-mono text-[0.7rem] text-primary">{k}</span>
          <span className="text-foreground">{label}</span>
        </div>
      ))}
      <p className="pt-2 text-[0.7rem] text-muted-foreground sm:col-span-2">Les raccourcis du cockpit sont ignorés pendant la saisie dans un champ. Un seul panneau s’ouvre à la fois : Échap le referme.</p>
    </div>
  );
}

function Cli({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const fleet = useQa((s) => s.fleet);
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const [article, setArticle] = useState<KbArticle | null>(null);

  const items = useMemo<Item[]>(() => {
    const devices: Item[] = (fleet ?? []).map((d: FleetDevice) => ({
      id: `dev-${d.id}`, group: 'Devices', label: `Prendre la main : ${d.name}`, hint: `${d.kind} ${d.os} ${d.osVersion} ${d.status === 'hors_ligne' ? 'hors ligne' : ''}`,
      icon: d.frame === 'tv' ? Tv : d.frame === 'web' ? Globe2 : Smartphone, run: (s: QaState) => s.setActiveDevice(d.id), cockpit: true,
    }));
    const kb: Item[] = KB_ARTICLES.map((a: KbArticle) => ({ id: a.id, group: 'Base de connaissances', label: a.title, hint: a.tags.join(' '), icon: BookOpen, kb: a }));
    const all = [...COMMANDS, ...devices, ...kb];
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return all;
    return all.filter((it: Item) => {
      const hay = `${it.label} ${it.hint} ${it.group}`.toLowerCase();
      return tokens.every((t: string) => hay.includes(t));
    });
  }, [fleet, query]);

  const run = (it: Item | undefined) => {
    if (!it) return;
    if (it.kb) return setArticle(it.kb);
    const s = useQa.getState();
    if (it.id === 'go-a') router.push('/');
    else if (it.id === 'go-b' || it.cockpit) router.push('/cockpit');
    it.run?.(s);
    onClose();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c: number) => Math.min(c + 1, Math.max(0, items.length - 1))); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c: number) => Math.max(0, c - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); run(items[cursor]); }
  };

  let lastGroup = '';
  return (
    <div className="grid min-h-0 flex-1 md:grid-cols-[1fr_300px]">
      <div className="flex min-h-0 flex-col">
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Terminal className="h-4 w-4 text-primary" aria-hidden />
          <input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); setCursor(0); }} onKeyDown={onKeyDown}
            placeholder="Tapez une commande, un device, un env ou une question…" aria-label="Commande"
            className="h-11 w-full bg-transparent font-mono text-sm text-foreground outline-none placeholder:text-muted-foreground" />
        </div>
        <ul className="max-h-[52vh] overflow-y-auto py-1" role="listbox" aria-label="Résultats">
          {items.length === 0 && <li className="px-4 py-6 text-center text-xs text-muted-foreground">Aucun résultat pour « {query} ».</li>}
          {items.map((it: Item, i: number) => {
            const Icon = it.icon;
            const header = it.group !== lastGroup ? it.group : null;
            lastGroup = it.group;
            return (
              <li key={it.id} role="option" aria-selected={i === cursor}>
                {header && <p className="eyebrow px-4 pb-1 pt-2">{header}</p>}
                <button type="button" onMouseEnter={() => setCursor(i)} onClick={() => run(it)}
                  className={`flex w-full items-center gap-2.5 px-4 py-1.5 text-left text-xs ${i === cursor ? 'bg-primary/15 text-foreground' : 'text-muted-foreground'}`}>
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="truncate text-foreground">{it.label}</span>
                  <span className="ml-auto truncate font-mono text-[0.65rem] text-muted-foreground">{it.hint}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <aside className="hidden border-l border-border bg-muted/40 p-4 md:block" aria-live="polite">
        {article ? (
          <div className="space-y-2">
            <p className="eyebrow">Base de connaissances</p>
            <h3 className="text-sm font-medium">{article.title}</h3>
            <p className="text-xs leading-relaxed text-foreground">{article.body}</p>
            <div className="flex flex-wrap gap-1 pt-1">{article.tags.map((t: string) => <span key={t} className="border border-border px-1.5 font-mono text-[0.62rem] text-muted-foreground">#{t}</span>)}</div>
          </div>
        ) : (
          <div className="space-y-2 text-xs text-muted-foreground">
            <p className="eyebrow">Astuce</p>
            <p>↑ ↓ pour naviguer, Entrée pour exécuter. Tapez « pause ad », « reset » ou « livebox ».</p>
            <p>Les articles de la base de connaissances s’affichent ici, sans ouvrir de nouvelle fenêtre.</p>
          </div>
        )}
      </aside>
    </div>
  );
}

function PaletteBody({close}:{close:()=>void}){const [assistant,setAssistant]=useState(false);const context=useQa(s=>s.activeExecution+':'+s.activeDeviceId+':'+s.currentTestId);return <><div className="flex gap-2 border-b p-2"><button className="btn" aria-pressed={!assistant} onClick={()=>setAssistant(false)}>Commandes</button><button className="btn" aria-pressed={assistant} onClick={()=>setAssistant(true)}>Assistant QA</button></div>{assistant?<QaAssistant key={context}/>:<Cli onClose={close}/>}</>;}
/** Overlay unique : barre de commande (Ctrl+K) ou aide raccourcis (?). Jamais empilés. */
export default function CommandPalette() {
  const overlay = useQa((s) => s.overlay);
  const setOverlay = useQa((s) => s.setOverlay);
  if (!overlay) return null;
  const close = () => setOverlay(null);
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 px-3 pt-[10vh]" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div role="dialog" aria-modal="true" aria-label={overlay === 'cli' ? 'Barre de commande' : 'Raccourcis clavier'} className="panel flex max-h-[75vh] w-full max-w-3xl flex-col shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-3 py-2">
          <span className="flex items-center gap-2 text-xs font-medium">
            {overlay === 'cli' ? <Terminal className="h-3.5 w-3.5 text-primary" /> : <Keyboard className="h-3.5 w-3.5 text-primary" />}
            {overlay === 'cli' ? 'Barre de commande' : 'Raccourcis clavier'}
          </span>
          <button type="button" className="btn-icon" onClick={close} aria-label="Fermer"><X className="h-3.5 w-3.5" /></button>
        </div>
        {overlay === 'cli' ? <PaletteBody close={close} /> : <HelpPanel />}
      </div>
    </div>
  );
}
