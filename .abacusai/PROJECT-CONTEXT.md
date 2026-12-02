# Domaine métier

TF1+ QA Cockpit est un outil de recette Data & Publicité.

## Contraintes d'architecture (prototype autonome)

- Aucune BDD ni authentification : données mockées (`lib/mock-fleet.ts`, `lib/mock-content.ts`, `lib/qa-api.ts`) et état géré par Zustand (`lib/qa-store.ts`, `lib/store-*.ts`).
- Les bugs injectés dans les scénarios sont volontaires pour la démonstration : ne pas les supprimer sauf demande explicite.
- Règle critique Xray × WizTower : aperçu obligatoire et confirmation manuelle avant tout envoi de verdict.

## Surfaces & raccourcis à couvrir en E2E

- Vue A (`/`) : pipeline builds, flotte, KPI campagne, santé écosystème (Xray, WizTower, Jira, Slack).
- Vue B (`/cockpit`) : 3 colonnes (Flotte/JDD/Pubs/Comptes/Appairage TV ; Miroir/Mini-App/Player/Mode Jumeaux ; Inspecteur Data/Pub/Fil) + tiroir bas (Anomalies Jira/Slack, Tests auto, Rapport PO PDF).
- Raccourcis clavier clés : `Ctrl+K` (palette), `?` (aide), `Espace` (lecture/pause), `R` (rotation), `N`/`O` (réseau/offline), `A`/`V` (anomalie/verdict), `P`/`C` (pause/vider hits), `1`/`2`/`3` (filtres hits).
  Modules :

- Dashboard
- Cockpit
- Data Inspector
- Publicité
- JDD
- Builds
- Appairage TV
- Paiement

Risques critiques :

1. tracking Data
2. campagnes publicitaires
3. lecteur vidéo
4. paiement
5. validation Xray
6. validation WizTower

Priorité des tests :

P1 -> publicité
P1 -> tracking
P1 -> lecture vidéo
P1 -> paiement
P2 -> UX
P3 -> design
