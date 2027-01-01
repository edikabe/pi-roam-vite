# Développer Vite Dev Server

[English](CONTRIBUTING.md) · Français

## Worktrees internes

Pour une mission dans `.worktrees/<mission>/`, installez les dépendances dans ce dossier et sélectionnez celui de son application dans le panneau. Vérifiez la révision servie. Si vous lancez le projet parent, excluez son propre dossier `.worktrees/` de la surveillance (`server.watch.ignored`) et des accès HTTP (`server.fs.deny`). Limitez ces règles à ce projet : une exclusion globale peut bloquer une application lancée dans un worktree. Le `.gitignore` ne restreint pas Vite.

## Installer les outils

Utilisez Node.js 26.15.1 ou plus récent et le SDK de Pi Roam 1.10.0. Cette version du SDK n’était pas disponible sur le registre npm public lors des tests. Un simple `npm install` peut échouer avec `E404`.

Avec une distribution locale de Pi Roam, définissez `PI_MODULES` sur le chemin absolu du dossier `node_modules` contenant `@earendil-works/pi-roam` et les bibliothèques Web de Pi. Sur Mac, cherchez le runtime actif sous `~/Library/Application Support/Pi/runtime/` et utilisez son dossier `pi-roam/node_modules`. Depuis la racine du dépôt :

```sh
: "${PI_MODULES:?Indiquez le dossier node_modules de la distribution Pi Roam}"
npm install --no-save --ignore-scripts \
  "$PI_MODULES/@earendil-works/pi-roam" \
  "$PI_MODULES/@earendil-works/elanor-react" \
  "$PI_MODULES/react" "$PI_MODULES/react-dom" \
  "$PI_MODULES/@types/react" "$PI_MODULES/@types/react-dom"
npm run check
npm test
npm run test:page
```

Cette commande utilise le SDK de la distribution pour les contrôles locaux sans inscrire son chemin dans le manifeste. Le verrou npm local est ignoré car il peut contenir des chemins propres à la machine. Ne versionnez pas le runtime. Les tests lancent des serveurs temporaires sur la boucle locale, ports 45872–45876. `npm run format` applique le formatage Biome.

## Vérifier les liens du chat en isolation

Définissez `CHROMIUM_BIN` avec le chemin absolu de Chrome ou Chromium. Le test utilise un Pi jetable, une réponse simulée et une application Vite temporaire sur un port local disponible (5173–5192). Lancez-le sans Prism, puis avec `VITE_PRISM` défini sur le chemin absolu d’une copie de confiance de Prism compatible avec votre SDK.

```sh
PI_ROAM_BROWSER_TESTS=1 node --import @earendil-works/pi-roam/v1/testing/register --test --test-timeout=90000 test/preview-links.browser.ts
```

## Tester dans Pi

Dans **Plugins**, ajoutez le chemin absolu du clone comme source locale, sans conserver en parallèle une autre copie de `edikabe.vite`. Appliquez les changements puis rechargez la page de Pi. Le rechargement du plugin peut arrêter les serveurs actifs.

Créez deux Things dans deux projets de test, vérifiez l’aperçu et le rechargement à chaud, puis arrêtez l’une et vérifiez que l’autre répond toujours. Pour tester le partage, utilisez uniquement un réseau privé de confiance. Terminez par un arrêt des deux serveurs.

## Organisation

- `src/links/` et `src/panel-list.ts` : associer un lien à un serveur actif accessible et transmettre la destination uniquement à la zone Coding concernée.
- `src/plugin.ts`, `plugin.json`, `src/contract.ts` : identité du plugin, schémas, méthodes et rôles.
- `src/server.ts` : accès à la machine, stockage par Thing et origines autorisées pour les cadres.
- `src/discovery.ts`, `src/discovery-server.ts`, `src/detect-project.ts` et `src/panel-suggestion.tsx` : droits de la session, détection locale et éclair près d’Envoyer. Vérifier l’espacement, la navigation au clavier, le survol, le tactile et la préservation du brouillon.
- `src/scripts.ts` : détection et lecture des profils de lancement Vite sans shell.
- `src/network.ts`, `src/relay.ts`, `src/share.ts` : interfaces réseau, relais et choix de l’aperçu côté client.
- `src/vision.ts`, `src/suggestions.ts` et `src/suggestion-ui.tsx` : tester avec un modèle simulé les permissions, l’absence de repli, les réponses périmées et la préservation du brouillon.
- `src/preview-bridge.ts`, `src/capture.ts`, `src/annotations.ts`, `src/selection.tsx` et `src/delivery.tsx` : tester la sélection, les annotations, l’annulation, l’ajout au brouillon sans envoi et l’envoi unique sur clic d’une suggestion. Ne jamais envoyer de message de test dans une vraie conversation.
- `src/dashboard.tsx` et `test/dashboard.test.ts` : instances actives, permissions par panneau et rejet des actions périmées.
- `src/sidebar/` et `test/sidebar*.test.*` : sélection des panneaux, état en direct sur les liens des discussions visibles, droits et préférence d’affichage. Vérifiez les discussions épinglées et le volet mobile lors d’une mise à jour de Pi Roam.
- `example/`, `src/demo.ts` : vérifiez la démo Alto, l’isolation des copies temporaires, leur suppression à l’arrêt et la conservation des réglages.
- `src/runner.ts` : résolution du CLI, réservation de port et cycle de vie du processus.
- `src/ui.tsx`, `src/panel.module.css` : composants et styles partagés.
- `src/web.tsx`, `src/preview.tsx` et `src/site-frame.tsx` : vue, réglages et diagnostic des blocages de l’aperçu.
- `src/worker.ts` : outils exposés aux agents.
- `test/runner.test.ts` : tests d’intégration et de non-régression.

Pour chaque modification d’interface, mettez à jour l’anglais et le français ensemble. Vérifiez les deux langues dans Pi Roam, y compris les erreurs et les libellés accessibles.
