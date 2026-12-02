# TF1+ QA Cockpit — Instructions Agents

Prototype autonome de cockpit QA pour la recette **Data & Publicité TF1+** (mobile, tablette, TV).

## Stack réelle

- Next.js (App Router) + React + TypeScript
- Tailwind CSS + shadcn/ui
- Zustand (stores découpés en slices dans `lib/store-*.ts`)
- Playwright (`playwright.config.ts`, `tests/`)
- Node.js ≥ 20.9 + Yarn (`yarn dev` sur `http://localhost:3000`)

## Contraintes métier non négociables

- **Outil 100 % autonome** : aucune base de données, aucune authentification. Toutes les données (`lib/mock-*.ts`, `lib/qa-api.ts`) sont simulées.
- **Bugs volontaires** : certains bugs injectés font partie de la démonstration. Ne jamais les corriger sans demande explicite.
- **Verdicts Xray × WizTower** : jamais d'envoi sans confirmation utilisateur et aperçu préalable obligatoire.

## Routage

- Contexte métier : `.abacusai/PROJECT-CONTEXT.md`
- Garde-fous stricts : `rules.md`
- Agents : `.abacusai/agents/` (`qa-orchestrator.md`, `react-specialist.md`, `playwright-specialist.md`)
- Skills : `.abacusai/skills/` (`bug-analysis.md`, `generate-tests.md`, `qa-review.md`)

## Workflow obligatoire

1. Comprendre la demande et lire les fichiers concernés.
2. Proposer un plan court avant modification.
3. Limiter strictement les changements au périmètre (voir `rules.md`).
4. Vérifier TypeScript, ESLint et les tests Playwright concernés.
5. Produire un résumé clair (impacts, risques, validation).

## Ordre de priorité

1. Fonctionnel
2. Data (conformité plan de taggage)
3. Publicité (preroll / midroll / Pause Ad)
4. Accessibilité (WCAG AA)
5. Performance
6. Qualité du code
