# TF1+ QA Cockpit — prise en main en cinq minutes

[Dashboard local](http://127.0.0.1:3000/) · [Cockpit du Pixel 8 en campagne Android RC4](http://127.0.0.1:3000/cockpit?device=px8&build=and-rc4&campaign=TFP-EX-1204)

**Question de recette :** « J’ai peu de temps. Sur quel appareil tester Android RC4, comment vérifier les hits, puis rendre un résultat à l’équipe ? » La démo répond à cette question sans compte, clé, installation réelle ni envoi externe.

### 1. Choisir une cible, sans l’installer

![Dashboard local : campagne, pipeline et accès à la flotte](dashboard.png)

Dans **Flotte multi-devices → Google Analytics**, activez **Deadline courte**. Le classement est calculé à partir d’un échantillon fictif. Un groupe sans mesure reste à `N/D`. Dans **Pipeline → Installer** sur Android RC4, sélectionnez les cibles recommandées : la couverture change, mais aucun téléchargement ne démarre. Fermez la fiche. Repliez une section, puis rechargez la page : son bouton reste disponible pour la réafficher. La cloche permet de filtrer les sources et de marquer les notifications comme lues.

### 2. Qualifier la bonne release

![Cockpit du Pixel 8, campagne RC4 et inspecteur DevTools ouvert](cockpit.png)

**Pipeline → Android `4.62.0-rc4 #8861` → Pixel 8 → Ouvrir le cockpit.** La campagne affichée doit être `TFP-EX-1204`. La RC3 peut rester installée : ouvrir la fiche ne modifie pas l’appareil. Dépliez **Inspecteur → DevTools → Inspecter le DOM du miroir** : les sélecteurs sont ceux des contrôles rendus dans le miroir, pas ceux d’un Pixel physique. **Résumé réseau** porte sur la cible et la session actives.

Appuyez sur **V** : vérifiez la campagne et le test dans l’aperçu, puis **Annuler**. Dans **Rapport PO**, téléchargez le PDF : **`rapport-qa-TFP-EX-1204.pdf`**. Pour obtenir une explication sans modifier le verdict : **Ctrl+K → Assistant QA → Expliquer le verdict**.

### 3. Relire, publier ou exporter

![Hub QA : destination Confluence de la RC4 et diff en attente de confirmation](hub.png)

Dans la fiche de release ou dans **Tests auto → Ouvrir le Hub QA**, choisissez **Confluence**, modifiez **Restitution QA**, puis **Prévisualiser la publication**. Vérifiez destination, campagne, version et lignes modifiées. **Annuler** ne publie rien. **Confirmer la publication simulée** incrémente uniquement la version de la copie locale.

Dans **Gherkin → Playwright**, exportez le scénario fourni ou collez un `.feature`. Ajoutez une étape inconnue : sa ligne est signalée et le téléchargement est bloqué. Le fichier `.spec.ts` est un test, pas un rapport d’exécution. Le bouton d’exécution demande explicitement le runner local facultatif.

### Où s’arrête la preuve ?

- **Réels et locaux :** interface, navigation, persistance des préférences, calcul de couverture, inspection du DOM rendu, fichiers PDF/JSON/TypeScript et exécution Chromium du runner lorsqu’il est activé.
- **Simulés par défaut :** appareils, installations, audience, compteurs métier, notifications initiales, publications et verdicts du parcours démo. Le travail de campagne est en mémoire jusqu’au rechargement.
- **À valider sur votre environnement :** identité d’entreprise, conventions du fournisseur, installations sur matériel, flux Teams/Slack/GA4 et publications Jira/Confluence/Xray. Un profil déclaré n’est pas une connexion validée. Un échec fournisseur reste un échec, sans bascule silencieuse en simulation.

Pour configurer un poste de recette connecté : [guide opérateur](../integrations.md).
