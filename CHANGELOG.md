# Changelog

## [1.4.0] — 2027-01-02

### English

- **Chat links.** Open a local link in the running Vite panel, even from another conversation in the same project. Keep the path, query and fragment, or return to the launch page without restarting. [Open links from chat](docs/guide.md#open-links-from-chat).
- **Live folder tracking.** Follow the session’s worktree and see its Git branch without reopening the panel. Pin a folder to keep it fixed. A running server never switches automatically.
- **Upgrade:** Stop active servers before updating and restart them afterwards. Existing panels keep their folder. Choose **Follow session folder** to opt in.

### Français

- **Liens du chat.** Ouvre un lien local dans le panneau Vite actif, même depuis une autre discussion du projet. Le chemin, les paramètres et l’ancre sont conservés. Reviens à la page de lancement sans redémarrer. [Ouvrir un lien du chat](docs/guide.fr.md#ouvrir-un-lien-du-chat).
- **Suivi en direct.** Le panneau peut suivre le worktree de la discussion et afficher sa branche Git sans réouverture. Tu peux aussi fixer un dossier. Un serveur actif ne change jamais de projet automatiquement.
- **Mise à jour :** arrête les serveurs actifs avant la mise à jour et relance-les ensuite. Les panneaux existants gardent leur dossier. Choisis **Suivre le dossier de discussion** pour activer le suivi.

## [1.3.0] — 2026-12-31

### English

- **Chat shortcut.** In a local Vite project, click the lightning bolt near **Send** to add a panel. The same button reopens it without creating a duplicate or starting the server. [How detection works](docs/guide.md#automatic-detection).
- **Sidebar status.** A bolt at the right of the session title marks a Vite panel, even when its tab is closed. It’s outlined when stopped and solid green when running. Hover for the port or hide the indicator in **Your preferences → Vite**. [Status details](docs/guide.md#sidebar-status).

**Upgrade:** Stop active Vite servers before updating and restart them afterwards. Existing panels keep their settings. No migration is needed.

### Français

- **Raccourci du chat.** Dans un projet Vite local, clique sur l’éclair près d’**Envoyer** pour ajouter un panneau. Le même bouton le rouvre sans créer de doublon ni démarrer le serveur. [Fonctionnement de la détection](docs/guide.fr.md#détection-automatique).
- **État dans la barre latérale.** Un éclair à droite du titre de la discussion signale un panneau Vite, même si son onglet est fermé. Il est vide à l’arrêt et vert plein quand Vite tourne. Survole-le pour voir le port ou masque-le dans **Vos préférences → Vite**. [Détail des états](docs/guide.fr.md#état-dans-la-barre-latérale).

**Mise à jour :** arrête les serveurs Vite actifs avant la mise à jour et relance-les ensuite. Les panneaux conservent leurs réglages. Aucune migration n’est nécessaire.

## [1.2.0] — 2026-12-29

- **English:** With Prism Islands active on desktop, open a local project link in a new live preview. Right-click for splits or the browser. Network links and standalone use keep their normal behavior.
- **Français :** Avec les îlots Prism actifs sur ordinateur, ouvre le lien local d’un projet dans un nouvel aperçu. Clic droit pour un split ou le navigateur. Les liens réseau et l’utilisation sans Prism restent inchangés.

**Upgrade:** Stop active servers before updating and restart them afterwards. No settings migration is needed. [Prism 0.3.0 or later](docs/guide.md#open-a-project-in-prism) is optional.

**Mise à jour :** arrête les serveurs actifs avant la mise à jour et relance-les ensuite. Aucune migration des réglages n’est nécessaire. [Prism 0.3.0 ou ultérieur](docs/guide.fr.md#ouvrir-un-projet-dans-prism) reste facultatif.

## [1.1.0] — 2026-12-26

### English

- **Try Alto** launches the interactive demo from the README. No project folder or manual dependency installation is needed. Each panel gets a temporary copy with sharing off. Restart keeps the copy; Stop removes it and restores your settings.
- **Add to draft** replaces Send. It attaches the annotated PNG and returns focus to the chat without changing your text or sending a message. Clicking an AI suggestion still sends the prompt, screenshot and current draft immediately.
- The selection toolbar hides network controls without resizing the preview or interrupting sharing. **QR code** opens a larger code on demand beside **Copy link**.
- A progress indicator names the model analyzing the crop. Captures preserve the proportions of the preview and reproduce modal dialogs, backdrops and web fonts more faithfully.
- The plugin sources now live in `src/` and supporting documentation in `docs/`. The public `./contract` export is unchanged.

**Upgrade:** Stop active servers before updating and restart them afterwards. Existing settings need no migration. See the [upgrade guide](docs/guide.md#upgrades).

### Français

- **Essayer Alto** lance la démo interactive du README. Aucun dossier à choisir ni dépendance à installer manuellement. Chaque panneau dispose d’une copie temporaire, partage désactivé. **Relancer** conserve la copie ; **Arrêter** la supprime et rétablit tes réglages.
- **Ajouter au brouillon** remplace **Envoyer**. Le plugin joint le PNG annoté et replace le curseur dans le chat sans modifier ton texte ni envoyer de message. Un clic sur une suggestion IA envoie toujours immédiatement la consigne, la capture et le brouillon actuel.
- La barre de sélection masque les commandes réseau sans redimensionner l’aperçu ni interrompre le partage. Le bouton **QR code**, à côté de **Copier le lien**, affiche le code en grand à la demande.
- Un indicateur affiche le nom du modèle qui analyse la zone. La capture conserve les proportions de l’aperçu et restitue plus fidèlement les fenêtres modales, leur arrière-plan et les polices web.
- Les sources du plugin se trouvent désormais dans `src/` et la documentation complémentaire dans `docs/`. L’export public `./contract` reste inchangé.

**Mise à jour :** arrête les serveurs actifs avant la mise à jour et relance-les ensuite. Aucune migration des réglages n’est nécessaire. Consulte le [guide de mise à jour](docs/guide.fr.md#mises-à-jour).

## [1.0.0] — 2026-12-26

**English:** First stable release, including all changes since 0.5.1. Existing project settings remain compatible. Stop active previews before updating and restart them afterwards.

**Français :** Première version stable, avec toutes les nouveautés depuis la 0.5.1. Les réglages existants restent compatibles. Arrête les aperçus actifs avant la mise à jour et relance-les ensuite.

- **English:** The launch form groups the project folder, profile, port and sharing controls. The preview toolbar and server cards use consistent icons, status badges and responsive layouts in both themes.
- **Français :** Le formulaire de démarrage regroupe dossier, profil, port et partage. La barre d’outils et les fiches des serveurs reprennent les mêmes icônes et pastilles d’état, avec un affichage adapté aux panneaux étroits et aux deux thèmes.

- **English:** Select a region in a taller preview and mark it with arrows, circles or rectangles. Optional AI suggestions use the current conversation model and focus on the marked element. Picking a suggestion or pressing Send submits the annotated PNG and the current draft immediately.
- **Français :** Sélectionne une zone dans un aperçu plus haut et ajoute des flèches, cercles ou rectangles. Les suggestions IA facultatives ciblent l’élément marqué avec le modèle de la conversation. Cliquer sur une suggestion ou sur Envoyer transmet immédiatement le PNG annoté et le brouillon courant.

- **English:** AI suggestions are on by default. Before you confirm, the selected model can receive the annotated crop, relative mark positions, project folder name and launch profile. Turn suggestions off before selecting sensitive content.
- **Français :** Les suggestions IA sont activées par défaut. Avant validation, le modèle choisi peut recevoir la zone annotée, la position relative des marques, le nom du dossier du projet et le profil. Désactive les suggestions avant de sélectionner un contenu sensible.

- **English:** Open Vite Dashboard or choose **Servers** in any preview. See accessible running instances, open their panels, show network QR codes and restart or stop them. Stopping all requires confirmation.
- **Français :** Ouvre le tableau de bord Vite ou choisis **Serveurs** dans un aperçu. Retrouve les instances accessibles, leurs panneaux et leurs QR codes réseau. Relance ou arrête un serveur, ou confirme l’arrêt groupé.

- **English:** If the preferred port is busy, try the next available port without changing the saved preference. Check IPv4 and IPv6 loopback and, when sharing at startup, the selected LAN address.
- **Français :** Si le port préféré est occupé, le panneau essaie les suivants sans modifier le réglage. Il vérifie la boucle locale IPv4 et IPv6 et, si le partage est activé au démarrage, l’adresse réseau choisie.

- **English:** The Vite panel follows each reader’s Pi Roam language, with English as the fallback. Controls, accessibility labels, status, errors and sharing notices are available in English and French. No settings migration is needed. See the [English guide](README.md).
- **Français :** Le panneau Vite suit la langue de Pi Roam de chaque utilisateur, avec l’anglais par défaut si la langue n’est pas prise en charge. Les commandes, libellés d’accessibilité, états, erreurs et messages de partage sont disponibles en français et en anglais. Aucune migration des réglages n’est nécessaire. Consulte le [guide en français](docs/README.fr.md).

## [0.5.1]

- Migrate stored panel settings to schema v3 so existing projects can save launch profiles and start again. Preserve the folder, port and pinned network interface.

## [0.5.0]

- Select a Vite launch profile from `dev` and `dev:*` in `package.json`. Use the `--open` path in the preview, links and QR code instead of launching a browser.
- Save settings on start. Toggle LAN sharing without restarting Vite or losing the local preview.
- Show a network link and QR code instead of an embedded HTTP frame on remote clients.

## [0.4.0]

- Select a private IPv4 explicitly, regardless of interface name. The preview and link use the selected address and bound port.
- Keep existing folders and ports but reset implicit sharing to local-only. There is no wildcard or fallback to another interface.
- Agent tools: `networks` lists choices; `lan: true` requires a `binding` ID.

## [0.3.0]

- **Breaking:** the plugin now uses `edikabe.vite`, the Thing kind is `edikabe.vite.server` and agent tools use `edikabe__vite__server__`. Update saved scripts and recreate existing panels under the new plugin ID. Settings are not migrated automatically.
- Publish the README, security notes and contributor guide in English.

## [0.2.0]

- Manage independent projects with one server per panel, automatic port selection and optional LAN access.
- Preview sites beside the conversation and report content security policy blocks.
- Let agents create, configure and control servers and read their status.
- Check device access, reject filesystem and home roots, and keep raw process output out of shared status.
