'use client';

import {
  Apple, CalendarClock, CheckCircle2, Clock, CreditCard, Link2, Loader2, RefreshCw, RotateCcw, Smartphone, Tv, UserCheck, Users, Wallet, XCircle,
} from 'lucide-react';
import { useQa, useShallow } from '@/lib/qa-store';
import { CAMPAIGN } from '@/lib/mock-fleet';
import type { AccountState, FleetDevice, TestAccount } from '@/lib/qa-types';
import type { PairMode } from '@/lib/store-types';
import { StatusPill, type Tone } from '@/components/qa/status';
import { Bar, SectionTitle, Segmented } from './ui';

const qa = useQa.getState;

const STATE: Record<AccountState, { tone: Tone; icon: typeof CheckCircle2; label: string }> = {
  actif: { tone: 'success', icon: CheckCircle2, label: 'Actif' },
  expire: { tone: 'danger', icon: XCircle, label: 'Expiré' },
  attente_reset: { tone: 'warning', icon: Clock, label: 'Attente reset' },
};

export function AccountsTab() {
  const { accounts, accountId, jdd } = useQa(useShallow((s) => ({ accounts: s.accounts, accountId: s.accountId, jdd: s.jdd })));
  const list = accounts ?? [];
  const current = list.find((a: TestAccount) => a.id === accountId);
  const progressValues = Object.values(jdd?.progress ?? {});
  const avg = progressValues.length ? progressValues.reduce((a: number, b: number) => a + b, 0) / progressValues.length : 0;

  return (
    <>
      <section>
        <SectionTitle icon={CalendarClock}>Reset PRÉPROD du lundi</SectionTitle>
        <div className="space-y-1.5 border border-warning/40 bg-warning/5 p-2 text-[0.68rem]">
          <p><span className="text-muted-foreground">Dernier :</span> {CAMPAIGN.lastReset}</p>
          <p><span className="text-muted-foreground">Prochain :</span> <span className="font-medium">{CAMPAIGN.nextReset}</span> ({CAMPAIGN.nextResetIn})</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button type="button" className="btn" onClick={() => qa().simulateReset()}><RotateCcw className="h-3 w-3" aria-hidden />Simuler reset</button>
            <button type="button" className="btn-primary" onClick={() => qa().startJdd()} disabled={jdd?.running}>
              {jdd?.running ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <Users className="h-3 w-3" aria-hidden />}
              Préparer les JDD / comptes
            </button>
          </div>
          {(jdd?.running || progressValues.length > 0) && (
            <div className="space-y-1 pt-1" aria-live="polite">
              <p className="flex justify-between"><span>Job TARS — réchauffage des comptes</span><span className="font-mono">{Math.round(avg)} %</span></p>
              <Bar value={avg} tone={jdd?.running ? 'info' : 'success'} />
              {jdd?.doneAt && <p className="text-success">Terminé à {jdd.doneAt}</p>}
            </div>
          )}
        </div>
      </section>

      <section>
        <SectionTitle icon={UserCheck} right={<span className="text-[0.62rem] text-muted-foreground">{list.length} comptes</span>}>Comptes de test</SectionTitle>
        <ul className="space-y-1" role="radiogroup" aria-label="Compte utilisé sur la cible">
          {list.map((a: TestAccount) => {
            const st = STATE[a.state] ?? STATE.actif;
            const active = a.id === accountId;
            const p = jdd?.progress?.[a.id];
            return (
              <li key={a.id}>
                <button type="button" role="radio" aria-checked={active} onClick={() => qa().setAccount(a.id)}
                  className={`w-full space-y-1 border px-2 py-1.5 text-left transition-colors ${active ? 'border-info/60 bg-info/10' : 'border-border bg-background hover:bg-accent'}`}>
                  <span className="flex items-center gap-1.5">
                    <span className="min-w-0 flex-1 truncate font-mono text-[0.68rem]">{a.email}</span>
                    <StatusPill tone={st.tone} icon={st.icon} label={st.label} />
                  </span>
                  <span className="flex items-center gap-1.5 text-[0.62rem] text-muted-foreground">
                    <span className="border border-border px-1 text-foreground">{a.offer}</span>
                    <span className="truncate">{a.note}</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[0.6rem] text-muted-foreground">
                    <span className="w-16 shrink-0">Chauffe {Math.round(p ?? a.warm)} %</span>
                    <Bar value={p ?? a.warm} tone={(p ?? a.warm) >= 100 ? 'success' : 'warning'} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <SectionTitle icon={Wallet}>Paiement sandbox</SectionTitle>
        <div className="space-y-1.5 border border-border bg-background p-2 text-[0.68rem]">
          <p className="flex items-center gap-1.5"><Apple className="h-3 w-3 text-muted-foreground" aria-hidden />iOS StoreKit : <span className="font-mono">sandbox.qa@icloud-test.com</span></p>
          <p className="flex items-center gap-1.5"><Smartphone className="h-3 w-3 text-muted-foreground" aria-hidden />Android licence test : <span className="font-mono">qa.payments@gmail-test.com</span></p>
          <p className="text-muted-foreground">Compte courant : <span className="text-foreground">{current?.offer ?? '—'}</span> · aucun débit réel (Premium mensuel 3,99 €).</p>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <button type="button" className="btn" onClick={() => qa().openPaywall()}><CreditCard className="h-3 w-3" aria-hidden />Ouvrir le paywall</button>
            <button type="button" className="btn" onClick={() => qa().resetFree()} disabled={current?.offer === 'Free'}><RotateCcw className="h-3 w-3" aria-hidden />Reset Gratuit</button>
          </div>
        </div>
      </section>
    </>
  );
}

const PAIR_HELP: Record<PairMode, string> = {
  auto: 'Le téléviseur est appairé automatiquement au compte courant.',
  jetable: 'Un compte jetable valable 24 h est créé pour cet appairage.',
  manuel: 'Parcours réel : Mon compte → Connecter un téléviseur dans l’app mobile, puis saisie du code.',
};

export function PairingTab() {
  const { pairing, fleet } = useQa(useShallow((s) => ({ pairing: s.pairing, fleet: s.fleet })));
  const tvs = (fleet ?? []).filter((d: FleetDevice) => d.platform === 'tv');
  const code = (pairing?.code ?? '').padEnd(6, '·').slice(0, 6).split('');
  const status = pairing?.status ?? 'idle';

  return (
    <section className="space-y-3">
      <SectionTitle icon={Tv}>Appairage TV</SectionTitle>
      <label className="block space-y-1 text-[0.68rem] text-muted-foreground">
        Téléviseur cible
        <select className="field w-full" value={pairing?.tvDeviceId} onChange={(e) => qa().setPairTv(e.target.value)}>
          {tvs.map((d: FleetDevice) => <option key={d.id} value={d.id} disabled={d.status === 'hors_ligne'}>{d.name}{d.status === 'hors_ligne' ? ' (hors ligne)' : ''}</option>)}
        </select>
      </label>
      <div>
        <p className="mb-1 text-[0.68rem] text-muted-foreground">Mode</p>
        <Segmented<PairMode> label="Mode d’appairage" value={pairing?.mode ?? 'auto'} onChange={(m: PairMode) => qa().setPairMode(m)} className="w-full [&>button]:flex-1 [&>button]:justify-center"
          options={[{ value: 'auto', label: 'Auto' }, { value: 'jetable', label: 'Compte jetable' }, { value: 'manuel', label: 'Manuel' }]} />
        <p className="mt-1 text-[0.65rem] text-muted-foreground">{PAIR_HELP[pairing?.mode ?? 'auto']}</p>
      </div>
      <div>
        <p className="mb-1 text-[0.68rem] text-muted-foreground">Code affiché sur le téléviseur (6 caractères)</p>
        <div className="grid grid-cols-6 gap-1" aria-label={`Code ${pairing?.code ?? ''}`}>
          {code.map((ch: string, i: number) => (
            <span key={i} className="flex h-10 items-center justify-center border border-border bg-background font-mono text-lg font-medium">{ch}</span>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" className="btn" onClick={() => qa().generatePairCode()} disabled={status === 'pending'}><RefreshCw className="h-3 w-3" aria-hidden />Nouveau code</button>
        <button type="button" className="btn-primary" onClick={() => qa().pairTv()} disabled={status === 'pending'}>
          {status === 'pending' ? <Loader2 className="h-3 w-3 animate-spin" aria-hidden /> : <Link2 className="h-3 w-3" aria-hidden />}Appairer
        </button>
        {pairing?.mode === 'manuel' && (
          <button type="button" className="btn" onClick={() => qa().navigate('tvpair')}><Smartphone className="h-3 w-3" aria-hidden />Ouvrir l’écran dans l’app</button>
        )}
      </div>
      <div aria-live="polite">
        {status === 'idle' && <StatusPill tone="muted" icon={Clock} label="Non appairé" />}
        {status === 'pending' && <StatusPill tone="info" icon={Loader2} spin label="Appairage en cours…" />}
        {status === 'paired' && <StatusPill tone="success" icon={CheckCircle2} label={`Appairé · ${pairing?.pairedAt ?? ''}`} />}
      </div>
    </section>
  );
}
