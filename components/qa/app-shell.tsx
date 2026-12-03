'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { useTheme } from 'next-themes';
import {
  Activity, Bot, Bug, ClipboardList, FileText, Gauge, GitBranch, HeartPulse, HelpCircle, LayoutDashboard, Menu, Minus,
  MonitorPlay, Moon, PanelLeftClose, PanelLeftOpen, Plus, Search, Smartphone, Sun, X, type LucideIcon,
} from 'lucide-react';
import { useQa } from '@/lib/qa-store';
import { useMounted } from '@/components/client-only';
import type { DrawerTab } from '@/lib/store-types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { SessionControls } from '@/app/cockpit/_components/cockpit-tools';
import QaRuntime from './qa-runtime';
import NotificationCenter from './notification-center';
import CommandPalette from './command-palette';

const VIEWS: { href: string; tag: string; label: string; icon: LucideIcon }[] = [
  { href: '/', tag: 'Vue A', label: 'Dashboard global', icon: LayoutDashboard },
  { href: '/cockpit', tag: 'Vue B', label: 'Cockpit de travail', icon: MonitorPlay },
];
const A_SECTIONS: { id: string; label: string; icon: LucideIcon }[] = [
  { id: 'campagne', label: 'KPIs & campagne', icon: Gauge },
  { id: 'flotte', label: 'Flotte multi-devices', icon: Smartphone },
  { id: 'pipeline', label: 'Pipeline builds', icon: GitBranch },
  { id: 'ecosysteme', label: 'Santé & écosystème', icon: HeartPulse },
];
const B_SECTIONS: { tab: DrawerTab; label: string; icon: LucideIcon }[] = [
  { tab: 'plan', label: 'Plan de test', icon: ClipboardList },
  { tab: 'anomalies', label: 'Anomalies & preuves', icon: Bug },
  { tab: 'auto', label: 'Tests auto', icon: Bot },
  { tab: 'rapport', label: 'Rapport PO', icon: FileText },
  { tab: 'sante', label: 'Santé du poste', icon: Activity },
];
const RATIONALE = [
  'Architecture 2 vues : piloter (Dashboard global) puis agir (Cockpit).',
  'Charte TF1 (bleu / rouge, Sora) × codes QA : densité, monospace, statuts icône + libellé + couleur.',
  'Sombre par défaut ou clair, angles droits, contraste WCAG AA, zoom haute résolution.',
];

function Logo({ compact }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex items-center">
        <span className="bg-[#173D9E] px-1.5 py-0.5 text-sm font-semibold tracking-tight text-white">TF1</span>
        <span className="bg-[#E8001D] px-1 py-0.5 text-sm font-semibold text-white">+</span>
      </span>
      {!compact && <span className="text-sm font-medium tracking-tight">QA Cockpit</span>}
    </span>
  );
}

function ThemeButton() {
  const mounted = useMounted();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = !mounted || resolvedTheme !== 'light';
  return (
    <button type="button" className="btn-icon" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? 'Passer au thème clair' : 'Passer au thème sombre'} title="Thème sombre / clair">
      {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
    </button>
  );
}

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname() ?? '/';
  const openDrawer = useQa((s) => s.openDrawer);
  const inCockpit = pathname.startsWith('/cockpit');
  return (
    <nav aria-label="Navigation principale" className="flex h-full flex-col gap-5 overflow-y-auto px-2 py-4">
      <div className="space-y-1">
        {!collapsed && <p className="eyebrow px-2 pb-1">Vues</p>}
        {VIEWS.map((v) => {
          const active = v.href === '/' ? pathname === '/' : pathname.startsWith(v.href);
          const Icon = v.icon;
          return (
            <Link key={v.href} href={v.href} onClick={onNavigate} title={collapsed ? `${v.tag} · ${v.label}` : undefined}
              className={`flex items-center gap-2.5 border-l-2 px-2 py-2 text-sm transition-colors ${active ? 'border-primary bg-primary/15 text-foreground' : 'border-transparent text-muted-foreground hover:bg-accent hover:text-foreground'}`}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {!collapsed && (
                <span className="flex flex-col leading-tight">
                  <span className="text-[0.62rem] uppercase tracking-[0.14em] text-muted-foreground">{v.tag}</span>
                  <span className="font-medium">{v.label}</span>
                </span>
              )}
            </Link>
          );
        })}
      </div>

      <div className="space-y-0.5">
        {!collapsed && <p className="eyebrow px-2 pb-1">{inCockpit ? 'Tiroir de travail' : 'Sections'}</p>}
        {inCockpit
          ? B_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <button key={sec.tab} type="button" onClick={() => { openDrawer(sec.tab); onNavigate?.(); }} title={collapsed ? sec.label : undefined}
                className="flex w-full items-center gap-2.5 px-2 py-1.5 text-left text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {!collapsed && sec.label}
              </button>
            );
          })
          : A_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            return (
              <a key={sec.id} href={pathname === '/' ? `#section-${sec.id}` : `/#section-${sec.id}`} onClick={onNavigate} title={collapsed ? sec.label : undefined}
                className="flex items-center gap-2.5 px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {!collapsed && sec.label}
              </a>
            );
          })}
      </div>

      {!collapsed && (
        <div className="mt-auto border-t border-border px-2 pt-4">
          <p className="eyebrow pb-2">Parti pris de design</p>
          <ol className="space-y-2 text-[0.7rem] leading-snug text-muted-foreground">
            {RATIONALE.map((line, i) => (
              <li key={line} className="flex gap-2"><span className="font-mono text-primary">{i + 1}</span><span>{line}</span></li>
            ))}
          </ol>
        </div>
      )}
    </nav>
  );
}

function ShellClock() {
  const clock = useQa(s => s.clock);
  return <time className="hidden w-16 shrink-0 text-right font-mono text-xs text-muted-foreground 2xl:inline" suppressHydrationWarning>{clock || '--:--:--'}</time>;
}

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? '/';
  const [pref, setPref] = useState<boolean | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const collapsed = pref ?? pathname.startsWith('/cockpit');
  const zoom = useQa((s) => s.zoom);
  const env = useQa((s) => s.env);
  const inCockpit = pathname.startsWith('/cockpit');
  const setZoom = useQa((s) => s.setZoom);
  const setOverlay = useQa((s) => s.setOverlay);
  const view = VIEWS.find((v) => (v.href === '/' ? pathname === '/' : pathname.startsWith(v.href))) ?? VIEWS[0];
  const zoomControls = (<div className="inline-flex items-center" role="group" aria-label="Zoom">
            <button type="button" className="btn-icon" onClick={() => setZoom(zoom - 10)} aria-label="Dézoomer" disabled={zoom <= 70}><Minus className="h-3.5 w-3.5" /></button>
            <button type="button" className="h-7 w-12 border-y border-border font-mono text-[0.68rem] hover:bg-accent" onClick={() => setZoom(100)} title="Réinitialiser le zoom">{zoom} %</button>
            <button type="button" className="btn-icon" onClick={() => setZoom(zoom + 10)} aria-label="Zoomer" disabled={zoom >= 150}><Plus className="h-3.5 w-3.5" /></button>
          </div>);
  const zoomStyle = { zoom: zoom / 100, '--qa-zoom': zoom / 100 } as CSSProperties;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <QaRuntime />
      <CommandPalette />

      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-border bg-card lg:flex ${collapsed ? 'w-14' : 'w-60'}`}>
        <div className="flex h-12 items-center justify-between border-b border-border px-3">
          <Link href="/" aria-label="Accueil QA Cockpit"><Logo compact={collapsed} /></Link>
        </div>
        <Sidebar collapsed={collapsed} />
        <button type="button" onClick={() => setPref(!collapsed)} className="flex h-9 items-center justify-center gap-2 border-t border-border text-xs text-muted-foreground hover:bg-accent hover:text-foreground" aria-label={collapsed ? 'Déplier la barre latérale' : 'Replier la barre latérale'}>
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <><PanelLeftClose className="h-4 w-4" /> Replier</>}
        </button>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="flex w-72 flex-col border-r border-border bg-card">
            <div className="flex h-12 items-center justify-between border-b border-border px-3">
              <Logo />
              <button type="button" className="btn-icon" onClick={() => setMobileOpen(false)} aria-label="Fermer le menu"><X className="h-4 w-4" /></button>
            </div>
            <Sidebar collapsed={false} onNavigate={() => setMobileOpen(false)} />
          </div>
          <button type="button" aria-label="Fermer le menu" className="flex-1 bg-black/60" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className={collapsed ? 'lg:pl-14' : 'lg:pl-60'}>
        <header className="sticky top-0 z-20 flex min-h-12 flex-wrap items-center gap-1 py-1 sm:h-12 sm:flex-nowrap border-b border-border bg-background/85 px-2 sm:gap-2 sm:px-3 backdrop-blur no-print">
          <button type="button" className="btn-icon lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Ouvrir le menu"><Menu className="h-4 w-4" /></button>
          <div className="hidden min-[420px]:block lg:hidden"><Logo compact /></div>
          <div className="hidden min-w-0 items-baseline gap-2 md:flex">
            <span className="text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">{view.tag}</span>
            <h1 className="truncate text-sm font-medium">{view.label}</h1>
          </div>
          {inCockpit && <SessionControls />}
          <button type="button" onClick={() => setOverlay('cli')} className={inCockpit ? 'btn studio-tool ml-auto' : 'mx-auto flex h-8 w-full max-w-md items-center gap-2 border border-input bg-card px-2.5 text-left text-xs text-muted-foreground hover:border-primary'} aria-label="Ouvrir la barre de commande">
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className={inCockpit ? 'hidden xl:inline' : 'truncate font-mono'}>{inCockpit ? 'Commandes' : 'devices, env, commandes, base de connaissances…'}</span>
            <span className={inCockpit ? 'hidden 2xl:flex gap-0.5' : 'ml-auto flex shrink-0 gap-0.5'}><span className="kbd">Ctrl</span><span className="kbd">K</span></span>
          </button>
          {!inCockpit && <span className={`hidden items-center gap-1 border px-2 py-1 font-mono text-[0.68rem] sm:inline-flex ${env === 'PROD' ? 'border-danger/50 bg-danger/10 text-danger' : 'border-info/40 bg-info/10 text-info'}`} title="Environnement courant">
            <span className={`h-1.5 w-1.5 ${env === 'PROD' ? 'bg-danger pulse-dot' : 'bg-info'}`} aria-hidden />
            {env === 'PROD' ? 'PROD' : 'PRÉPROD'}
          </span>}
          <NotificationCenter /><ShellClock />
          {inCockpit ? <Popover><PopoverTrigger asChild><button type="button" className="btn studio-tool font-mono" data-testid="zoom-trigger" aria-label="Régler le zoom">{zoom} %</button></PopoverTrigger><PopoverContent align="end" aria-label="Zoom du cockpit" data-testid="zoom-panel" data-qa-layer className="w-auto">{zoomControls}</PopoverContent></Popover> : <div className="hidden sm:block">{zoomControls}</div>}
          <ThemeButton />
          <button type="button" className="btn-icon" onClick={() => setOverlay('help')} aria-label="Aide et raccourcis clavier" title="Raccourcis ( ? )"><HelpCircle className="h-3.5 w-3.5" /></button>
        </header>
        <main style={zoomStyle}>{children}</main>
      </div>
    </div>
  );
}
