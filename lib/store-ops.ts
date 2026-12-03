// Store — opérations métier : flotte, pipeline, comptes/JDD, appairage, preuves, anomalies, verdicts, jobs.
import { toast } from 'sonner';
import { randInt } from './hit-factory';
import { analyzeTest } from './qa-analysis';
import { compatible, installRecord } from './install-targets';
import { requestAction } from './integrations/action-client';
import { qaApi } from './qa-api';
import { EXPECTED_VERSION } from './mock-fleet';
import type { Anomaly, Build, Capture, FleetDevice, Hit, TestAccount, TestCase } from './qa-types';
import { findDevice, getContent, nowStamp } from './store-core';
import type { GetFn, InstallJob, ParallelRun, QaActions, QaState, SetFn } from './store-types';

type OpsKeys =
  | 'toggleKeepAlive' | 'startInstall' | 'tickInstalls' | 'moveBuild' | 'tickPipeline' | 'simulateReset' | 'startJdd' | 'tickJdd' | 'resetFree'
  | 'generatePairCode' | 'setPairMode' | 'setPairTv' | 'pairTv' | 'setFormatFilter' | 'capture' | 'openAnomalyDraft' | 'updateAnomalyDraft'
  | 'discardAnomalyDraft' | 'submitAnomaly' | 'openVerdict' | 'updateVerdictDraft' | 'cancelVerdict' | 'confirmVerdict' | 'tickParallel'
  | 'startAutoRun' | 'tickAutoRun' | 'tickHealth';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const WITBE_SHOTS = ['/images/lci.jpg', '/images/jt20h.jpg', '/images/koh-lanta.jpg', '/images/ad-creative.jpg'];
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function createOpsSlice(set: SetFn, get: GetFn): Pick<QaActions, OpsKeys> {
  const act = (label: string) => get().recordAction(label);
  const sendingAnomalies = new WeakSet<object>();
  let nextIssue = 4840; // Les anomalies de démo initiales précèdent cette série.
  const pendingVerdicts = new Set<string>();
  const currentTest = (): TestCase | undefined => get().tests.find((t: TestCase) => t.id === get().currentTestId);
  return {
    toggleKeepAlive: (id) => {
      const d = findDevice(get(), id);
      const enabled = !d.keepAlive;
      set((s: QaState) => ({ fleet: s.fleet.map((f: FleetDevice) => (f.id === id ? { ...f, keepAlive: enabled, history: [{ when: nowStamp(), who: 'Vous', what: enabled ? 'Keep-Alive activé' : 'Keep-Alive désactivé' }, ...f.history] } : f)) }));
      void qaApi.fleet.keepAlive(id, enabled);
      toast.success(`${d.short} : Keep-Alive ${enabled ? 'activé (device maintenu UP)' : 'désactivé'}.`);
    },
    startInstall: (deviceId, buildId, connected = false) => {
      const s = get();
      const d = s.fleet.find(target => target.id === deviceId);
      if (!d) return void toast.error('Appareil inconnu : aucune installation lancée.');
      const b = s.builds.find((x: Build) => x.id === buildId);
      if (!b) return;
      if (d.status === 'hors_ligne') return void toast.error(`${d.short} est hors ligne : installation impossible.`);
      if (!compatible(d, b)) return void toast.error(`Build ${b.target} incompatible avec ${d.short} (${d.buildTarget}).`);
      if (s.installs.some((j: InstallJob) => j.deviceId === deviceId)) return void toast.info('Une installation est déjà en cours sur ce device.');
      const warns: string[] = [];
      if (b.env === 'prod') warns.push('build PROD sur la flotte PRÉPROD');
      if (b.version !== EXPECTED_VERSION) warns.push(`version ${b.version} ≠ attendue ${EXPECTED_VERSION}`);
      const warning = warns.length ? warns.join(' · ') : null;
      if (connected) {
        const job = { deviceId, buildId, version:b.version, env:b.env, progress:0, warning, connected:true };
        set({installs:[...s.installs,job]});
        return requestAction('install',{device:deviceId,build:buildId}).then(receipt=>{
          if(receipt.device!==deviceId||receipt.build!==buildId||!get().installs.includes(job))throw new Error('Confirmation incohérente.');
          set(st=>({fleet:st.fleet.map(f=>f.id!==deviceId?f:{...f,installedBuild:b.version,history:[{when:nowStamp(),who:'Fournisseur',what:installRecord(b)},...f.history]})}));
          toast.success(d.short+' : installation confirmée par le fournisseur.');
        }).finally(()=>set(st=>({installs:st.installs.filter(j=>j!==job)})));
      }
      set({ installs: [...s.installs, { deviceId, buildId, version: b.version, env: b.env, progress: 0, warning }] });
      act(`Installer ${b.version} (${b.number}) sur ${d.short}`);
      void qaApi.fleet.install(deviceId, buildId);
      if (warning) toast.warning(`Contrôle version/env : ${warning}`);
    },
    tickInstalls: () => {
      const s = get();
      if (!s.installs.length) return;
      const done = s.installs.filter((j: InstallJob) => !j.connected && j.progress + 20 >= 100);
      const doneIds = new Set(done.map((j: InstallJob) => j.deviceId));
      set({
        installs: s.installs.filter((j: InstallJob) => !doneIds.has(j.deviceId)).map((j: InstallJob) => j.connected ? j : ({ ...j, progress: j.progress + 20 })),
        fleet: done.length
          ? s.fleet.map((f: FleetDevice) => {
              const j = done.find((x: InstallJob) => x.deviceId === f.id);
              const artifact = j && s.builds.find(b => b.id === j.buildId);
              return j && artifact ? { ...f, installedBuild: j.version, history: [{ when: nowStamp(), who: 'Vous', what: installRecord(artifact) }, ...f.history] } : f;
            })
          : s.fleet,
      });
      done.forEach((j: InstallJob) => {
        toast.success(`${j.version} installé sur ${findDevice(get(), j.deviceId).short}.`);
        if (j.deviceId === get().activeDeviceId) get().launchApp(true);
      });
    },
    moveBuild: (buildId, to) => {
      const b = get().builds.find((x: Build) => x.id === buildId);
      if (!b || b.status === to) return;
      set((s: QaState) => ({ builds: s.builds.map((x: Build) => (x.id === buildId ? { ...x, status: to, progress: to === 'en_cours' ? x.progress ?? 10 : null } : x)) }));
      void qaApi.builds.move(buildId, to);
      toast.success(`${b.target} ${b.version} → ${to === 'go_prod' ? 'Go prod' : to === 'no_go' ? 'No go' : to === 'en_cours' ? 'En cours' : to === 'livre' ? 'Livré' : to === 'en_test' ? 'En test' : 'Bloqué'}`);
    },
    tickPipeline: () => {
      const s = get();
      if (!s.builds.some((b: Build) => b.status === 'en_cours')) return;
      const finished: Build[] = [];
      const builds = s.builds.map((b: Build) => {
        if (b.status !== 'en_cours') return b;
        const progress = Math.min(100, (b.progress ?? 0) + 2);
        if (progress >= 100) {
          finished.push(b);
          return { ...b, progress: null, status: 'livre' as const, note: 'Livré automatiquement par la CI' };
        }
        return { ...b, progress };
      });
      set({ builds });
      finished.forEach((b: Build) => toast.success(`Build ${b.target} ${b.version} livré en PRÉPROD.`));
    },
    simulateReset: () => {
      set((s: QaState) => ({
        accounts: s.accounts.map((a: TestAccount) => (a.state === 'expire' ? { ...a, warm: 0 } : { ...a, warm: 0, state: 'attente_reset' as const, note: 'Historique vidé par le reset' })),
        jdd: { running: false, progress: {}, doneAt: null },
      }));
      act('Simuler reset PRÉPROD');
      void qaApi.preprod.simulateReset();
      toast.warning('Reset PRÉPROD simulé : historiques et recommandations vidés.');
    },
    startJdd: () => {
      const s = get();
      if (s.jdd.running) return void toast.info('Le job de préparation des JDD est déjà en cours.');
      const targets = s.accounts.filter((a: TestAccount) => a.state !== 'expire');
      const progress: Record<string, number> = {};
      targets.forEach((a: TestAccount) => { progress[a.id] = a.warm >= 100 ? 100 : a.warm; });
      set({ jdd: { running: true, progress, doneAt: null } });
      act('Préparer les JDD / comptes');
      void qaApi.preprod.prepareJdd(targets);
      toast.info(`Job TARS lancé : chauffe de ${targets.length} comptes.`);
    },
    tickJdd: () => {
      const s = get();
      if (!s.jdd.running) return;
      const progress: Record<string, number> = {};
      Object.entries(s.jdd.progress).forEach(([id, p]: [string, number]) => { progress[id] = p >= 100 ? 100 : clamp(p + randInt(7, 15)); });
      const allDone = Object.values(progress).every((p: number) => p >= 100);
      set({
        jdd: { running: !allDone, progress, doneAt: allDone ? nowStamp() : null },
        accounts: s.accounts.map((a: TestAccount) => (progress[a.id] === undefined ? a : { ...a, warm: progress[a.id] ?? a.warm, state: allDone ? 'actif' : a.state, note: allDone ? 'Rails et historique prêts (JDD)' : a.note })),
      });
      if (allDone) toast.success('JDD prêts : comptes chauffés, rails personnalisés disponibles.');
    },
    resetFree: () => {
      const s = get();
      const acc = s.accounts.find((a: TestAccount) => a.id === s.accountId);
      if (!acc) return;
      set({ accounts: s.accounts.map((a: TestAccount) => (a.id === acc.id ? { ...a, offer: 'Free' } : a)), app: { ...s.app, paywall: null } });
      act(`Reset Gratuit → ${acc.email}`);
      void qaApi.accounts.resetSandbox(acc.id);
      toast.success(`${acc.email} repassé en offre Free (sandbox).`);
    },
    generatePairCode: () => {
      let code = '';
      for (let i = 0; i < 6; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)] ?? 'A';
      set((s: QaState) => ({ pairing: { ...s.pairing, code, status: 'idle', pairedAt: null } }));
    },
    setPairMode: (mode) => set((s: QaState) => ({ pairing: { ...s.pairing, mode, status: 'idle' } })),
    setPairTv: (tvDeviceId) => set((s: QaState) => ({ pairing: { ...s.pairing, tvDeviceId, status: 'idle' } })),
    pairTv: () => {
      const s = get();
      if (s.pairing.status === 'pending') return;
      const acc = s.accounts.find((a: TestAccount) => a.id === s.accountId);
      const tv = findDevice(s, s.pairing.tvDeviceId);
      const email = s.pairing.mode === 'jetable' ? `qa.jetable.${s.pairing.code.toLowerCase()}@tf1-test.fr` : acc?.email ?? '';
      set({ pairing: { ...s.pairing, status: 'pending' } });
      act(`Appairer ${tv.short} (code ${s.pairing.code}, mode ${s.pairing.mode})`);
      void qaApi.accounts.pairTv(s.pairing.code, s.pairing.mode, email).then(() => {
        set((st: QaState) => ({ pairing: { ...st.pairing, status: 'paired', pairedAt: nowStamp() } }));
        get().emit([{ kind: 'data', event: 'tv_pairing_success', vars: { page_name: 'tv_pairing', pairing_mode: s.pairing.mode, tv_device: tv.short } }], { noise: ['datadog'] });
        toast.success(`${tv.short} appairé à ${email}.`);
      });
    },
    setFormatFilter: (formatFilter) => set({ formatFilter }),

    capture: (kind) => {
      const s = get();
      const d = findDevice(s, s.activeDeviceId);
      const content = getContent(s.app.contentId);
      const id = s.seq + 1;
      const cap: Capture = {
        id, kind, time: nowStamp(), device: d.short, image: content?.image ?? '/images/the-office.jpg', size: kind === 'video' ? '8,1 Mo' : '402 Ko',
        label: kind === 'video' ? `Clip 60 s — ${content?.title ?? 'écran ' + s.app.screen}` : `${content?.title ?? 'Écran ' + s.app.screen} — ${s.app.ad ? 'pub en cours' : 'capture'}`,
      };
      set({
        seq: id,
        captures: [cap, ...s.captures].slice(0, 40),
        anomalyDraft: s.anomalyDraft ? { ...s.anomalyDraft, evidence: [...s.anomalyDraft.evidence, { kind, label: `${kind === 'video' ? 'clip-60s' : 'capture'}-${id}.${kind === 'video' ? 'mp4' : 'png'}` }] } : null,
      });
      toast.success(kind === 'video' ? 'Vidéo des 60 dernières secondes enregistrée.' : 'Capture d’écran enregistrée.');
    },
    openAnomalyDraft: () => {
      const s = get();
      const t = currentTest();
      const d = findDevice(s, s.activeDeviceId);
      const ours = s.hits.filter((h: Hit) => h.ours && h.source === 'cockpit');
      const flagged = ours.filter((h: Hit) => h.missing.length > 0 || h.envWarn).slice(-4);
      const logHits = flagged.length ? flagged : ours.slice(-3);
      const first = flagged[flagged.length - 1];
      set({
        anomalyDraft: {
          title: first ? `${first.event} : ${first.missing.length ? `clé(s) manquante(s) ${first.missing.join(', ')}` : 'medium_environment ≠ preprod'} (${d.short})` : `${t?.title ?? 'Anomalie'} — comportement inattendu`,
          severity: first ? 'Majeure' : 'Mineure',
          testKey: t?.key ?? '',
          device: `${d.short} · ${d.os} ${d.osVersion}`,
          build: d.installedBuild ?? '—',
          steps: s.actions.slice(-6).map((a) => a.label),
          logs: JSON.stringify(logHits.map((h: Hit) => ({ time: h.time, event: h.event, url: h.url, missing: h.missing, payload: h.payload })), null, 2),
          evidence: [...s.captures.slice(0, 2).map((c: Capture) => ({ kind: c.kind, label: `${c.kind === 'video' ? 'clip' : 'capture'}-${c.id}.${c.kind === 'video' ? 'mp4' : 'png'}` })), { kind: 'log' as const, label: `hits-${s.session}.json` }],
        },
        drawerTab: 'anomalies',
        drawerSize: s.drawerSize === 'closed' ? 'open' : s.drawerSize,
      });
      act('Créer une anomalie (brouillon)');
    },
    updateAnomalyDraft: (patch) => set((s: QaState) => ({ anomalyDraft: s.anomalyDraft ? { ...s.anomalyDraft, ...patch } : null })),
    discardAnomalyDraft: () => set({ anomalyDraft: null }),
    submitAnomaly: async ({ draft, jira, slack }) => {
      const origin = get();
      if (!draft || origin.anomalyDraft !== draft || (!jira && !slack)) throw new Error('Aperçu de l’anomalie périmé.');
      if (sendingAnomalies.has(draft)) throw new Error('Envoi déjà en cours.');
      sendingAnomalies.add(draft);
      const key = 'TFP-' + nextIssue++;
      const anomaly: Anomaly = { ...draft, key, status: 'Ouverte', created: nowStamp(), reporter: 'Vous (Lead QA)', jira, slack };
      try {
        if (jira && !(await qaApi.jira.createIssue(anomaly, key)).ok) throw new Error('Création Jira refusée.');
        if (slack && !(await qaApi.slack.post('#qa-tf1plus', ':rotating_light: ' + key + ' — ' + draft.title)).ok) throw new Error('Publication Slack refusée.');
        set(st => {
          const active = st.activeExecution === origin.activeExecution;
          const work = active ? st : st.inactiveWork[origin.activeExecution];
          if (!work) return {};
          const result = { anomalies: [anomaly, ...work.anomalies], tests: work.tests.map(t => t.key === draft.testKey ? { ...t, anomaly: key } : t) };
          if (active) return { ...result, anomalyDraft: st.anomalyDraft === draft ? null : st.anomalyDraft };
          return { inactiveWork: { ...st.inactiveWork, [origin.activeExecution]: { ...work, ...result } } };
        });
        toast.success(key + ' créée · ' + origin.activeExecution);
      } finally { sendingAnomalies.delete(draft); }
    },
    openVerdict: (verdict) => {
      const s = get();
      const t = currentTest();
      if (!t) return;
      const suggestion = analyzeTest(t, s.hits).suggestion;
      set({ verdictDraft: { execution: s.activeExecution, session: s.session, testKey: t.key, evidences: s.captures.length, testId: t.id, verdict: verdict ?? (suggestion === 'A_FAIRE' ? 'PASS' : suggestion), comment: t.comment ?? '' }, inspectorTab: 'fil' });
    },
    updateVerdictDraft: (patch) => set((s: QaState) => ({ verdictDraft: s.verdictDraft ? { ...s.verdictDraft, ...patch } : null })),
    cancelVerdict: () => set({ verdictDraft: null }),
    confirmVerdict: async (draft,publish) => {
      const before = get();
      if (!draft || draft !== before.verdictDraft || draft.execution !== before.activeExecution || draft.session !== before.session || draft.testId !== before.currentTestId) throw new Error('Aperçu périmé : préparez à nouveau le verdict.');
      const id = draft.execution + '/' + draft.testKey;
      if (pendingVerdicts.has(id)) throw new Error('Envoi déjà en cours.');
      pendingVerdicts.add(id);
      try {
        if (publish) await publish();
        else {const result = await qaApi.xray.setVerdict(draft.execution, draft.testKey, draft.verdict, draft.comment);
          if (!result.ok) throw new Error('Verdict non accepté.');}
        const apply = (tests: TestCase[]) => tests.map(t => t.id === draft.testId ? { ...t, verdict: draft.verdict, comment: draft.comment, executedAt: nowStamp() } : t);
        set(s => {
          if (s.activeExecution === draft.execution) return { tests: apply(s.tests), verdictDraft: s.verdictDraft === draft ? null : s.verdictDraft };
          const work = s.inactiveWork[draft.execution];
          return work ? { inactiveWork: { ...s.inactiveWork, [draft.execution]: { ...work, tests: apply(work.tests) } } } : {};
        });
        if (get().activeExecution === draft.execution) act('Verdict ' + draft.verdict + ' confirmé → ' + draft.testKey);
        toast.success('Verdict ' + draft.verdict + ' envoyé à Xray pour ' + draft.testKey + ' · ' + draft.execution);
      } finally { pendingVerdicts.delete(id); }
    },
    tickParallel: () => {
      const s = get();
      if (s.mode !== 'parallele' || !s.parallel.some((p: ParallelRun) => p.result === null)) return;
      const parallel = s.parallel.map((p: ParallelRun, i: number) => {
        if (p.result) return p;
        const progress = clamp(p.progress + randInt(4, 11));
        return { ...p, progress, result: progress >= 100 ? (i === 1 ? 'FAIL' as const : 'PASS' as const) : null };
      });
      set({ parallel });
      if (parallel.every((p: ParallelRun) => p.result)) toast.info('Exécution parallèle terminée : voir les résultats sous le miroir.');
    },
    startAutoRun: (box) => {
      if (get().autoRun.status === 'running') return;
      set({ autoRun: { status: 'running', progress: 0, box, captures: [] } });
      act(`Lancer le script sur ${findDevice(get(), box).short}`);
      void qaApi.witbe.run(box, 'script');
    },
    tickAutoRun: () => {
      const r = get().autoRun;
      if (r.status !== 'running') return;
      const progress = clamp(r.progress + 8);
      const shots = Math.floor(progress / 25);
      const captures = WITBE_SHOTS.slice(0, shots);
      set({ autoRun: { ...r, progress, captures, status: progress >= 100 ? 'done' : 'running' } });
      if (progress >= 100) toast.success(`Scénario Witbe terminé sur ${findDevice(get(), r.box).short} : ${captures.length} captures.`);
    },
    tickHealth: () => {
      const h = get().health;
      const drift = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v + randInt(-4, 4)));
      set({ health: { cpu: drift(h.cpu, 18, 88), ram: drift(h.ram, 45, 86), disk: h.disk, temp: drift(h.temp, 46, 71), tick: h.tick + 1 } });
    },
  };
}
