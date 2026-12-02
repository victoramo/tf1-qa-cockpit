# TF1+ QA Cockpit — v1.0.0

Prototype de cockpit QA pour la recette **Data & Pub** de l'application **TF1+** (mobile, tablette, TV).
C'est un outil autonome : aucune base de données, aucune authentification. Toutes les données (flotte, builds, JDD, hits, campagnes pub) sont **simulées** et les bugs injectés sont volontaires, pour la démonstration.

## Fonctionnalités principales

- **Vue A — Dashboard global (`/`)** : pipeline des builds, flotte d'appareils, KPI de campagne, santé de l'écosystème (Xray, Wiztower, Jira, Slack…).
- **Vue B — Cockpit (`/cockpit`)** : 3 colonnes et un tiroir bas repliable.
  - À gauche : Flotte & Builds, JDD, Pubs, Comptes & Paiement, Appairage TV.
  - Au centre : miroir de l'appareil, mini-app et lecteur, mode Jumeaux.
  - À droite : inspecteur Data (hits, conformité du plan de taggage), Pub (preroll / midroll / Pause Ad) et Fil.
  - En bas : anomalies (aperçu Jira / Slack), tests automatisés, Rapport PO en PDF.
- **Verdicts Xray × Wiztower** : ils ne sont jamais envoyés sans confirmation, et un aperçu est obligatoire avant tout envoi.
- **Palette de commandes** (`Ctrl+K`), aide des raccourcis (`?`), thème sombre ou clair, zoom, accessibilité WCAG AA.

## Démarrage

Prérequis : Node.js ≥ 20.9 et Yarn.

```bash
yarn install
yarn dev        # http://localhost:3000
```

Build de production :

```bash
yarn build
yarn start
```

## Structure

```
app/                 pages : / (Vue A) et /cockpit (Vue B)
components/qa/       shell, palette de commandes, raccourcis, badges de statut
components/ui/       composants d'interface
lib/mock-*.ts        données simulées (flotte, contenus)
lib/qa-api.ts        couche API mockée (ENDPOINTS + http()), prête à brancher
lib/qa-store.ts      store zustand en slices (store-*.ts)
public/              images et icônes
```

## Raccourcis clavier

| Touche          | Action                               |
| --------------- | ------------------------------------ |
| `Ctrl+K`        | Palette de commandes                 |
| `?`             | Aide des raccourcis                  |
| `Échap`         | Fermer l'overlay / retour            |
| `Espace`        | Lecture / pause                      |
| `R`             | Rotation de l'appareil               |
| `N` / `O`       | Changer de réseau / mode hors ligne  |
| `A` / `V`       | Brouillon d'anomalie / verdict       |
| `P` / `C`       | Pause de la capture / vider les hits |
| `1` / `2` / `3` | Filtre des hits : tous / Data / Pub  |

## Auteur

— Lead QA, TF1+
