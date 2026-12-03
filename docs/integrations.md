# Exploiter le cockpit sans confondre démo et connexion

**Par défaut :** lancer `yarn dev --hostname 127.0.0.1`. La flotte et les fournisseurs sont simulés, le registre serveur est en lecture seule, aucune opération externe n’est déclenchée automatiquement. Le sélecteur PRÉPROD/PROD est l’environnement testé, pas une autorisation réseau. Utiliser le [parcours de revue](presentation/README.md) sans configurer quoi que ce soit.

## Identité et registre

- Démo serveur : `QA_AUTH_MODE=demo` ; un administrateur de développement peut définir `QA_DEMO_ROLE=admin` **uniquement sur une instance liée à la boucle locale**, jamais sur le LAN. Il peut administrer les profils de démo et lancer le runner local si activé, mais pas interroger un fournisseur. Le rôle de démonstration ne donne pas d’accès API en production.
- En environnement d’entreprise : `QA_AUTH_MODE=proxy|oidc`. Le frontal authentifiant **retire les assertions fournies par les clients**, puis présente une assertion RS256 dans `x-qa-assertion`. Le serveur vérifie `QA_AUTH_PUBLIC_KEY`, `QA_AUTH_ISSUER`, `QA_AUTH_AUDIENCE`, le sujet, l’expiration et `qa_role=reader|admin`. Le mode OIDC attend l’assertion vérifiée par cette passerelle : ce n’est pas un écran de login ni une découverte JWKS automatique. Mutations seulement avec une identité admin et un Origin de même origine. L’API refuse l’accès si la configuration manque.
- `QA_REGISTRY_DIR` : chemin absolu hors dépôt, défaut `~/.tf1-qa-cockpit`. Registres `demo` et `verified` séparés, écritures JSON atomiques **mono-instance**. Interface : Santé → Profils serveur. Une sonde réussie est datée par son résultat, une définition enregistrée n’atteste pas la santé. Une modification des paramètres privés exige leur ressaisie. Pas de secret dans le formulaire ni dans les variables `NEXT_PUBLIC_*`.

## Autoriser une opération

Les variables ci-dessous sont **réservées au processus serveur**. Ne pas committer de fichier d’environnement. Le service doit être activé dans le registre vérifié, avec une capacité correspondant à l’opération. `QA_PROVIDER_PROFILES` contient la liste exacte des paramètres réseau approuvés ; `QA_ACTION_BINDINGS` associe chaque opération à un seul service et limite les appareils, builds ou documents. Exemple **non fonctionnel** (domaine réservé) :

    QA_PROVIDER_PROFILES=[{"id":"audience-qa","mode":"rest","endpoint":"https://metrics.example.invalid/qa/audience","secretRef":"ga4-reader"}]
    QA_ACTION_BINDINGS={"audience":{"service":"audience-qa"}}

Déclarer le même profil REST, capacité `audience`, méthode GET dans Santé. Si nécessaire, injecter la valeur de l’alias dans le processus sous `QA_SECRET_GA4_READER` ; ne jamais l’envoyer au navigateur. L’endpoint doit déjà produire le contrat attendu ou passer par une passerelle d’entreprise qui le normalise. Ce n’est pas un connecteur natif GA4, Atlassian ou Teams installé automatiquement.

| Capacité | Entrée / restriction serveur | Résultat exigé |
| --- | --- | --- |
| `health` | REST HEAD ou initialisation MCP HTTP | Statut HTTP valide ; réponse JSON-RPC valide pour MCP |
| `audience` | Lecture des cohortes agrégées | Tableau de {cohort, devices, share} ; identifiants sans double compte, somme ≤ 100 % |
| `diagnostics` | Identifiant dans `devices` | Même device, statut online/offline, latencyMs, errors ; pas de logs bruts |
| `install` | Appareil et build dans `devices` / `builds`, cibles compatibles | Même device, même build, status = installed ; « accepted » ou un simple 200 ne suffisent pas |
| `document` et `publish` | Entrées `documents` : triplets {execution,source,key} ; lecture et écriture peuvent utiliser des services distincts | Lecture : triplet, title, body, version. Écriture : triplet, status = published, version suivante ; pour un verdict : appliedStatus identique au statut demandé |

En REST : lecture GET (paramètres métier) ou POST JSON, mutation POST/PUT/PATCH. En Webhook sortant : POST JSON. En MCP : HTTP JSON-RPC, outil précisé par `tool` dans la liaison serveur, réponse structurée ou JSON texte. Ni shell libre, ni transport stdio : un commandRef peut être déclaré mais ne sera pas exécuté. Redirections interdites, délais et volumes bornés. Les erreurs ne déclenchent pas de simulation de secours.

**Publications :** la route générique ne publie pas. Le serveur relit la destination avant de préparer le diff puis à la confirmation ; l’identifiant d’aperçu est lié à l’identité, à une version, un profil, un contenu et expire après cinq minutes. Une seule confirmation par aperçu. Le fournisseur doit appliquer le contrôle de version et l’idempotence (REST : If-Match et Idempotency-Key), y compris si sa réponse se perd. Après un timeout : vérifier l’état distant avant de retenter. Les brouillons et aperçus ne sont pas durables ; pas d’outbox distribuée.

## Notifications et options

- Webhook entrant : `POST /api/integrations/webhooks/{id}`. Profil activé de mode webhook, capacité events, espace vérifié. `QA_INCOMING_BINDINGS` associe l’identifiant à {source,secretRef} ; source parmi Builds, Slack, Runs, Teams et clé HMAC d’au moins 32 caractères. Contrat JSON : {id: UUID, kind: ready | failed | updated | scheduled}. En-têtes x-qa-time (secondes Unix), x-qa-signature (HMAC-SHA256 hex du timestamp + point + corps UTF-8 exact). Fenêtre de cinq minutes. Aucun message brut conservé ; les 80 dernières notifications sont dédoublonnées en mémoire. Dans la cloche, **Actualiser le flux serveur**.
- Runner : installer Chromium avec `yarn playwright install chromium`, puis activer `QA_RUNNER_ENABLED=1` sur un poste autorisé. Origine de test locale `QA_RUNNER_ORIGIN` (défaut http://127.0.0.1:3000). Livrer aussi le script scripts/qa-runner.mjs et Playwright sur la machine du runner. Un run à la fois, 16 scénarios maximum, pas d’exécution de TypeScript fourni. L’export .spec.ts ne requiert pas le runner. Pour un export téléchargé : le placer dans tests/e2e et utiliser `yarn playwright test recette-cockpit.spec.ts`.
- LLM optionnel : `QA_LLM_URL` (HTTPS, API compatible chat/completions), `QA_LLM_MODEL` et `QA_LLM_KEY` côté serveur. Seulement après clic avec identité vérifiée. Un thème et trois compteurs partent, pas la question libre, les logs, les documents, les noms d’appareils ni les secrets du registre. Aucune action ou publication depuis la réponse du modèle.

**Avant un usage réel :** tester sur un bac à sable fournisseur avec une identité et une destination dédiées, vérifier les portées des clés, les règles de rétention et les accusés métier. Les tests du dépôt n’envoient rien aux systèmes d’entreprise.
