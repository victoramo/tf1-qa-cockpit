# TF1+ QA Cockpit — feuille de route et point de reprise

**Objectif :** passer d’une release à sa campagne, préparer les cibles et qualifier les résultats, sans rendre le poste dépendant d’un service externe.

**Architecture retenue :** application Next.js unique, un store public `useQa`, opérations simulées dans `lib/qa-api.ts`. Pour le futur mode connecté, les vues utilisent la même façade ; les Route Handlers valident les entrées et les droits, résolvent les destinations autorisées et appellent les adaptateurs côté serveur. Un appel réel échoué ne devient jamais un succès simulé. `PRÉPROD/PROD` indique l’environnement testé et non le mode de connexion.

**Exécution :** `superpowers:executing-plans` ou `superpowers:subagent-driven-development`. Référence métier : `.abacusai/PROJECT-CONTEXT.md`, `AGENTS.md`, `RULES.md` et plan approuvé dans la conversation. Lots de 3 à 5 fichiers, tests compris. Pas de suppression de tests, pas de changement de `package.json` sans accord. Préserver Studio graphite, les raccourcis, les bugs pédagogiques et le PDF Rapport PO. Aucune clé fournisseur à saisir dans le navigateur, à mettre en store ou à committer.

## Livraison à évaluer

La [présentation illustrée](../../presentation/README.md) donne le parcours de recette et le [guide opérateur](../../integrations.md) précise les frontières serveur. Les descriptions « futur » plus bas sont les critères et le point de reprise **historiques** de 2B.

| Phase | Livré et observable | Limite explicite |
| --- | --- | --- |
| 2C–2E | Formulaire 4 protocoles, profils et droits, sonde, actions REST/Webhook/MCP HTTP JSON, entrée HMAC, installation unitaire/groupée avec reçu distinct | Pas d’exécution shell/stdio, pas de fournisseur d’entreprise validé |
| 3 | 4 sections repliables, préférences, cloche partagée et flux authentifié à actualiser | Historique entrant borné, mono-instance ; pas de synchronisation continue en arrière-plan |
| 4 | Classement par cohortes, couverture sans doublons, Deadline courte, import de mesures serveur | Jeu fictif par défaut ; le profil GA4 doit exposer le contrat agrégé |
| 5 | DOM et localisateurs du miroir, résumé et export expurgé, compteurs distants pour une cible autorisée | Pas de navigateur distant ni de console libre |
| 6 | Hub par campagne, import JSON, lecture distante, publications versionnées, diff et confirmation, verdict Xray avec reçu, conversion .feature et worker Chromium distinct | Contrat normalisé à adapter aux API de l’entreprise ; le worker ne rejoue que le vocabulaire documenté |
| 7 | Guide local via Ctrl+K et consultation LLM explicite à compteurs minimaux | Modèle externe non activé en démo ; aucun outil de confirmation pour l’assistant |

## Ce qui fonctionne en simulation

| Lot | Point d’entrée | Comportement à conserver |
| --- | --- | --- |
| 1A — Releases / campagnes | `lib/releases.ts`, `lib/store-releases.ts` | Deux exécutions distinctes : `TFP-EX-1187` et Android RC4 `TFP-EX-1204`. Retrouver les tests, verdicts, anomalies et preuves au retour dans une campagne. |
| 1B — Verdict et Rapport PO | `lib/store-ops.ts`, `inspector-fil.tsx`, `drawer-report.tsx` | L’aperçu, l’envoi simulé et le PDF portent la même exécution. Une réponse asynchrone reste dans sa campagne d’origine ; un aperçu remplacé ne confirme pas le suivant. |
| 1C — Fiche release / lien | Dashboard → Pipeline → version de la build | Voir changements, US et critères d’acceptation ; choisir campagne et appareil. Ouvrir le cockpit ne lance ni installation ni envoi. Cible inconnue, incompatible ou hors ligne : pas de miroir de repli. |
| 1D — Contexte visible | Dashboard, en-tête, Plan de test et Tests auto | Identifier la campagne active et distinguer la build ciblée de la version installée. |
| 1E — Installation en lot | Dashboard → Pipeline → Installer | Cibles de même type et canal. Appareil hors ligne désactivé ; pas de présélection d’un appareil en test. Le moteur `startInstall` reste commun aux parcours individuel et groupé. |
| 2A et interface démo de 2D — Registre | Santé du Dashboard et du Cockpit | `s.ecosystem` est la source de vérité. Les deux vues permettent ajout, modification, contrôle simulé, désactivation et suppression confirmée. Seule la configuration **simulée** du registre est conservée dans ce navigateur, pas les résultats des campagnes. |

**Ordre ajusté :** la partie locale de 2D ne dépend d’aucun fournisseur. Elle peut être utilisée avant 2B/2C. Une carte « simulée » ou un contrôle local réussi ne prouve pas la disponibilité d’un service externe.

## Phase 2 — administration et protocoles génériques

- [x] **2B — registre serveur mono-instance** : persistance JSON atomique hors du dépôt ; création, liste, consultation, remplacement et suppression. Les définitions sont validées avant écriture. Les réponses ne contiennent que des métadonnées publiques, jamais les endpoints, commandes, références de secret, clés ou jetons. L’UI autonome de 2A continue à fonctionner sans utiliser cette API.
- **Autorisation 2B** : adaptateur côté serveur, rôle de démo local lecteur ou administrateur, jamais déterminé par le navigateur. Aucun compte, BDD ni IdP requis en démo. Un rôle local autorise uniquement l’administration des définitions de démonstration, sans requête fournisseur. SSO par proxy de confiance et OIDC sont des points de branchement sélectionnables côté serveur ; tant qu’aucun adaptateur vérifié n’est installé, refuser les requêtes dans ces modes. Pas de repli vers la démo en production.
- **Recette 2B** : lecteur → lecture seule ; administrateur local → CRUD durable après redémarrage ; mode inconnu ou non branché → refus ; configurations invalides, doublons et échecs disque → erreur explicite, sans divulgation ni écrasement de données. Tester sur un répertoire temporaire, jamais sur le registre utilisateur.
- [ ] **2C — transports génériques** : REST, MCP et Webhook sur destinations/profils autorisés ; vérifier capacités et santé quand le protocole le permet, sans exécuter de commande libre. Webhooks entrants authentifiés ; erreur ou délai dépassé ≠ succès simulé.
- [ ] **2D — formulaire « Ajouter / Configurer un service »** : sélecteur explicite **API REST / MCP / Webhook / Simulé-Démo**. REST : endpoint, méthode et capacités ; MCP : endpoint ou référence de commande autorisée et capacités ; Webhook : endpoint et méthode/événements ; Démo : aucun champ réseau. Pour les protocoles concernés, sélectionner une référence opaque de secret géré côté serveur, jamais une valeur secrète. Une configuration compatible avec ces protocoles doit pouvoir être déclarée sans coder un connecteur par outil. Afficher les droits et distinguer désactivé, non configuré, simulé et connecté.
- [ ] 2E : installations connectées ; ne déclarer « Prêt à tester » qu’après confirmation fournisseur, jamais à partir du ticker de démo.

### Recette historique du jalon 2B, avant les lots suivants

- **Dans l’interface** : Dashboard → Santé & écosystème et Cockpit → Santé du poste restent en démo navigateur. Le formulaire multi-protocole est prévu en 2D. Une entrée serveur n’apparaît pas encore dans ces cartes.
- **Lecture locale** : démarrer Next en développement sur la boucle locale (`yarn dev --hostname 127.0.0.1`), puis ouvrir `http://127.0.0.1:3000/api/integrations/services`. Un registre neuf renvoie `[]` ; une collection alimentée renvoie uniquement les métadonnées. Un fichier illisible ou corrompu renvoie 503, pas une liste vide.
- **Variables serveur** : `QA_AUTH_MODE=demo` (défaut), `QA_DEMO_ROLE=reader` (défaut) ou `admin` pour administrer **uniquement sur une instance de développement liée à la boucle locale**. Le rôle est commun au processus : ce n’est pas une authentification multi-utilisateur. Ne pas exposer une instance démo admin sur le LAN ou via un proxy. En production le rôle démo est refusé par l’API ; l’UI de simulation reste indépendante. Les modes réservés `proxy` et `oidc` refusent l’accès jusqu’au branchement d’un vérificateur.
- **Stockage mono-instance** : `QA_REGISTRY_DIR` est un chemin absolu hors dépôt (défaut : `~/.tf1-qa-cockpit`). Les définitions de démo sont dans `demo/services.json` ; un futur mode vérifié utilisera un espace distinct. Aucun fichier créé à la simple consultation d’une collection neuve.
- **API** : GET/POST sur `/api/integrations/services` ; GET/PUT/DELETE sur `/api/integrations/services/{id}`. Toute mutation exige un Origin de même origine ; POST/PUT exigent du JSON. Exemple de définition REST (méthode enregistrée, **jamais appelée** en 2B) :

```json
{"id":"ci-demo","name":"CI de recette","role":"Builds","icon":"build","enabled":true,"interval":60,"capabilities":["builds"],"mode":"rest","endpoint":"https://ci.example.invalid/releases","method":"GET","secretRef":"ci-reader"}
```

Pour MCP, choisir un endpoint ou un `commandRef` (alias, pas une commande shell), pas les deux. Pour Webhook, endpoint et méthode POST ; pour Simulé, aucun champ de transport. Ne jamais insérer de secret dans une URL ou un libellé. Aucun profil n’exécute, ne publie ni ne reçoit de webhook dans ce lot.

## Critères de sortie du plan initial

| Phase | Découpage | Critère de sortie |
| --- | --- | --- |
| 3 — Notifications et repli | 3A : KPI, non-lus et préférences de repli indépendantes ; 3B cloche et préférences en démo ; 3C flux connectés | **Chacune** des quatre sections de la Vue A (KPIs & campagne, Pipeline builds PRÉPROD, Flotte multi-devices, Santé & écosystème) a son propre bouton accessible pour la masquer/réduire **et la réafficher en un clic**. Le contrôle reste accessible après repli ; état restauré après rechargement, sans perte de données. Notifications builds, Slack, runs et Teams dédoublonnées. |
| 4 — Priorisation GA4 | 4A calcul par cohorte, catégorie et écosystème ; 4B carte Google Analytics / Flotte et sélection partagée ; 4C connecteur | Carte **Top 3 par audience** : Mobile Android et Mobile iOS séparés ; Tablette Android et iPadOS séparés ; IPTV/TV (box et TV), et Web si pertinent. Afficher jusqu’à trois appareils par groupe sans inventer de données ; accès direct à **Deadline courte** et à l’ouverture du cockpit sur l’appareil. Même couverture dans flotte, préparation et installation, sans double comptage ; métrique absente = `N/D`. |
| 5 — DevTools | 5A capacités device/DOM ; 5B panneau d’inspection ; 5C diagnostics connectés | Cible active autorisée, commandes prédéfinies, traces expurgées ; pas de console générale. |
| 6 — Hub QA bidirectionnel | 6A imports structurés et import/collage Gherkin `.feature` ; 6B Hub ; 6C aperçus et confirmations ; 6D écritures Jira/Xray **et retour Confluence** ; 6E conversion Gherkin → Playwright ; 6F runner | Confluence : afficher la page cible et le **diff** avant toute publication, figer la version et le contenu, invalider un aperçu périmé et exiger une confirmation manuelle à usage unique. Gherkin : convertir les étapes reconnues en un `.spec.ts` Playwright exploitable ; lister les étapes non reconnues sans les transformer en succès. Export distinct de l’exécution. |
| 7 — Assistant | 7A aide locale contextuelle ; 7B ouverture depuis `Ctrl+K` ; 7C LLM serveur optionnel | Utile sans fournisseur ; peut expliquer/préparer mais pas confirmer ni envoyer. |

## Vérification de chaque lot

1. Écrire et exécuter le test de régression ou de parcours ciblé avant le correctif.
2. Exécuter `yarn tsc --noEmit --incremental false`, puis ESLint sur les fichiers TypeScript du lot.
3. Exécuter la suite complète `yarn test:e2e`, pas uniquement le nouveau scénario. Aucun envoi à un fournisseur réel en CI.
4. Parcours de référence : **Pipeline → Android `4.62.0-rc4 #8861` → Pixel 8 → ouvrir le cockpit → `V` → Rapport PO**. L’aperçu et le nom du PDF doivent contenir `TFP-EX-1204`, même si la version installée avant toute installation est encore RC3.
