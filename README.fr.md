# Vite Dev Server

[English](README.md) · [Voir tous les plugins Pi Roam d’edikabe](https://edikabe.github.io/pi-roam-plugins/)

Choisis `dev`, `dev:debug` ou un autre profil Vite de ton `package.json` et affiche le résultat à côté de ta conversation Pi Roam. Scanne un code QR pour tester la même URL sur ton téléphone. Gère tes projets en cours depuis le [tableau de bord Vite](#tableau-de-bord-vite).

[Sélectionne et annote une zone](#annoter-et-envoyer-une-zone-de-laperçu) pour interroger Pi sur un objet précis, une mise en page ou un bug éventuel. Un clic sur une suggestion envoie l’image, la consigne affichée et le brouillon en cours.

**Passage à la version 1.0.0 :** arrête les serveurs Vite actifs avant la mise à jour et relance-les ensuite. Les panneaux conservent leurs réglages. Les **Suggestions IA**, activées par défaut, font analyser la zone par le modèle de la conversation avant validation. Désactive-les avant de sélectionner un contenu sensible.

**Langue :** le panneau suit la langue de Pi Roam. Il prend en charge le français et l’anglais et revient à l’anglais pour les autres langues. Changer de langue ne redémarre pas Vite et ne modifie pas le projet. Les noms de scripts, chemins, numéros de port, adresses et contenus de l’application restent tels que le projet ou la machine les fournit.

## Démarrage rapide

1. Dans Pi Roam, ouvre **Plugins → Ajouter un plugin** et saisis `git:github.com/edikabe/pi-roam-vite`. Recharge une fois la page Pi après l’installation.
2. Ouvre une session dans un **projet Vite local de confiance** dont les dépendances sont déjà installées.
3. Demande à l’agent : **« Crée un panneau Vite pour cette session et ouvre-le à côté de la conversation sans démarrer le serveur. »**
4. Vérifie le dossier du projet, le [profil de lancement](#profils-de-lancement) et le port préféré. Clique sur **Démarrer Vite** et attends que le panneau indique **En ligne**. Modifie un fichier source pour voir l’aperçu se mettre à jour.
5. Si tu le souhaites, coche **Ouvrir sur le réseau** et [scanne le code QR](#aperçu-sur-téléphone-ou-tablette) depuis un téléphone connecté au même réseau.

Créer un panneau sans le démarrer laisse le serveur à l’arrêt. Fermer le panneau laisse le serveur en marche. Supprimer l’objet (Thing) ou décharger le plugin arrête le processus qu’il gère.

> Vite exécute le code du projet sur la machine qui héberge Pi. Le partage sur le réseau local peut exposer les sources sans authentification. Lis les [consignes de sécurité](SECURITY.fr.md) avant de partager un serveur.

**Mise à jour depuis la version 0.3 :** les panneaux existants conservent leur dossier et leur port, mais démarrent en mode local uniquement. Sélectionne à nouveau une adresse pour partager. Recharge la page Pi une fois pour actualiser les autorisations d’intégration de l’aperçu.

**Mise à jour depuis la version 0.2 :** l’identifiant du plugin a changé en 0.3. Avant de mettre à jour, note le dossier, le port et le réglage de partage de chaque panneau, puis arrête son serveur. Installe le nouveau plugin et recrée les panneaux. Le nouvel identifiant ne récupère pas automatiquement les objets existants. Consulte le [journal des modifications](CHANGELOG.md).

## Annoter et envoyer une zone de l’aperçu

1. Ouvre l’aperçu intégré à côté d’une seule conversation en mode agent avec les pièces jointes activées. Clique sur **Sélectionner une zone**, puis trace un rectangle. L’image se fige sur place ; l’application continue de tourner derrière.
2. Ajuste un coin ou retrace la zone. Choisis **Flèche**, **Cercle** ou **Rectangle**, puis fais glisser le pointeur dans la sélection ou touche l’endroit à marquer. **Annuler le dernier tracé** retire un motif. Échap ou **Annuler** abandonne la capture.
3. **Un clic sur une suggestion ou sur Envoyer à Pi déclenche immédiatement l’envoi.** Une suggestion envoie la consigne affichée et le PNG annoté. Le bouton principal utilise ton texte ou, si tu n’as rien écrit, demande à Pi d’examiner la zone. Dans les deux cas, le brouillon existant est inclus : relis-le avant de cliquer. Pi attend la fin du transfert de l’image avant de transmettre le message.

Relance les serveurs démarrés avant cette évolution. La CLI de Vite charge une configuration de développement temporaire en dehors du projet. Elle reprend la configuration d’origine et ajoute un petit script à l’aperçu. Sur demande, celui-ci utilise `html2canvas-pro` fourni par le plugin pour reproduire localement la partie visible de la page. Aucun fichier à modifier ni dépendance à installer dans le projet. Certains styles, ressources externes, cadres intégrés et scènes WebGL peuvent être absents ou différer de l’original. Vérifie l’aperçu figé avant de confirmer.

### Suggestions IA

Quand **Suggestions IA** est coché (par défaut), une courte pause après le tracé ou l’ajustement d’une zone ou d’une annotation lance l’analyse **avant validation**. Le modèle choisi dans la conversation principale reçoit la zone annotée réduite (576 px maximum sur le grand côté), la position relative des marques, le nom du dossier du projet et le profil de lancement, avec les consignes et la langue de réponse. Aucun chemin complet, fichier source ou historique du chat. Un fournisseur distant peut facturer chaque analyse. Décoche l’option **avant de tracer la zone** pour une capture sans analyse. Annuler ne rappelle pas une image déjà transmise.

La pointe de la flèche ou le centre du dernier motif indique la cible. Les suggestions peuvent proposer d’ajouter, modifier ou supprimer un objet précis, d’améliorer une interface ou d’examiner un bug possible. Tu peux envoyer sans attendre. Le plugin ne change jamais de modèle. Après un changement de modèle, retrace la zone pour utiliser le nouveau.

## Tableau de bord Vite

Clique sur **Serveurs** dans un panneau Vite ou demande « Crée un tableau de bord Vite et ouvre-le à côté du chat ». Lorsqu’il est visible, il s’actualise toutes les trois secondes. Il liste les serveurs démarrés par le plugin dans les sessions où tu peux lire le panneau d’origine, pas les processus lancés manuellement dans un terminal.

Chaque fiche indique le dossier, le profil, le port réel, la durée de fonctionnement et le partage. Ouvre le panneau d’origine ou suis le lien de l’aperçu. **QR code** est disponible pour les serveurs partagés. Avec les droits de contrôle et l’accès à l’appareil, tu peux relancer ou arrêter chaque serveur. **Tout arrêter** demande confirmation et cible seulement les instances listées, jamais un processus démarré ou relancé entre-temps. Fermer le tableau de bord n’arrête rien.

Un agent peut créer ce panneau avec `edikabe__vite__dashboard__make({})`, puis appeler `edikabe__vite__dashboard__list({ thing })`. Le résultat contient les serveurs `servers` visibles par cet agent. Utilise leur identifiant `thing` avec les outils ci-dessous. Les droits d’un agent et d’une personne peuvent différer.

## Profils de lancement

Quand Vite est arrêté, **Lancement** liste les scripts `dev` et `dev:*` trouvés dans le fichier `package.json` du projet. Exemple :

```json
{
  "scripts": {
    "dev": "vite",
    "dev:debug": "vite --open /?debug=1"
  }
}
```

| Choix | Résultat |
| --- | --- |
| `npm run dev` | L’application par défaut, par exemple `http://127.0.0.1:5173/`. |
| `npm run dev:debug` | L’application à l’adresse `/?debug=1` dans le même panneau. Le lien réseau et le code QR conservent aussi `?debug=1`. |
| **Vite direct** | Vite sans les arguments d’un script. C’est aussi le mode utilisé si aucun profil n’est détecté. |

Le plugin utilise `--open` pour définir l’URL de l’aperçu au lieu d’ouvrir un navigateur sur le serveur. C’est ton application qui décide de l’effet de `debug=1`. Clique sur **Arrêter** pour changer de profil. **Relancer** réutilise le choix enregistré.

**Ce qui s’exécute :** le panneau interprète les scripts comme des options de lancement de Vite et non comme des commandes shell. Il appelle directement la CLI Vite du projet, sans déclencher les scripts du cycle de vie npm. Il reconnaît les commandes Vite directes, les alias simples comme `npm run dev -- --open /demo` et les raccourcis locaux comme `open http://localhost:5173/demo && vite`. Le panneau contrôle l’hôte et le port, même avec `vite --host`. Les destinations externes, les enchaînements arbitraires de commandes shell et les commandes intermédiaires non prises en charge portent la mention **non compatible**.

## Configurer un projet

Arrête le serveur pour afficher les réglages. Le formulaire regroupe le dossier, le profil de lancement, le port et le partage réseau. Modifie les réglages, puis clique sur **Démarrer Vite** pour enregistrer et démarrer en une étape. Les réglages appartiennent au panneau, pas au dépôt du projet.

| Réglage | Par défaut | Options |
| --- | --- | --- |
| Dossier du projet | Dossier de la session à la création | Chemin absolu vers un projet local. Changer le dossier de la session ne déplace pas un panneau existant. |
| Port préféré | Automatique (`0`) | Le panneau essaie `5173` ou le port choisi, puis les suivants. Après `5192`, il reprend à `5173` sans tester deux fois le même port. Chaque redémarrage réessaie le port préféré en premier. |
| Partage réseau | Désactivé | Adresse locale (`127.0.0.1`) et une adresse IPv4 privée si le partage est activé. |

### Aperçu sur téléphone ou tablette

Coche **Ouvrir sur le réseau** avant ou après le démarrage. Vite reste sur `127.0.0.1`. Sur la machine hôte, le panneau affiche les deux URL et génère localement un code QR pour la seule URL réseau. Décoche la case pour déconnecter immédiatement les clients réseau sans redémarrer Vite.

Les pages Pi ouvertes via localhost ou une adresse de bouclage intègrent l’aperçu local. Avec les autres adresses, le panneau affiche un code QR et **Ouvrir dans le navigateur** à la place du cadre HTTP. Ouvre le lien sur le même réseau que le serveur. Si tu accèdes à Pi par un nom de domaine depuis la machine qui exécute Vite, tu peux choisir explicitement l’aperçu local.

Le panneau privilégie `en0` (souvent le Wi-Fi sur Mac) ou une interface sans fil `wl*`, puis une interface Ethernet si elle est la seule possible. En cas d’ambiguïté, choisis une adresse. Les VPN ne sont pas sélectionnés automatiquement. Le panneau revérifie l’interface et l’IP enregistrées au démarrage. Si l’adresse a changé, décoche puis recoche la case pour choisir à nouveau.

## Compatibilité

- Testé sous macOS avec Pi Roam 1.10.0, Node.js 26.15.1 et Vite 8.4.5. Le plugin utilise `pi.environments` et **Cet appareil**, pas une machine SSH.
- Installe une version de Node compatible avec la version de Vite de ton projet. Le plugin cherche `node` dans `~/.local/share/mise/installs/node/latest/bin`, `/opt/homebrew/bin`, `/usr/local/bin` et `/usr/bin`, dans cet ordre. Le Node intégré à l’application Mac peut refuser des dépendances natives, d’où l’utilisation d’une installation distincte.
- Le plugin lance directement `node_modules/vite/bin/vite.js` depuis le projet choisi et remonte les dossiers parents pour les monorepos. Il n’installe pas de dépendances et n’exécute pas de script npm `dev`. Les projets nécessitant un serveur personnalisé, HTTPS ou des variables propres au shell peuvent se comporter différemment.

## Dépannage

| Symptôme | Solution à essayer |
| --- | --- |
| Le lien direct fonctionne, mais l’aperçu reste vide après l’installation | Recharge **la page Pi** (`⌘ R` sur Mac), pas seulement l’aperçu. La page doit récupérer la nouvelle politique de sécurité du contenu. |
| Pas d’aperçu intégré sur le téléphone | C’est normal. Utilise **Ouvrir dans le navigateur** sur le même réseau. |
| Un script manque ou est désactivé | Vérifie que le nom est `dev` ou commence par `dev:` et que la commande correspond à un [profil pris en charge](#profils-de-lancement). Arrête Vite pour changer de profil. |
| Vite introuvable | Vérifie le dossier et installe les dépendances avec le gestionnaire de paquets du projet. |
| Le serveur ne démarre pas | Vérifie le port et la version de Node. Lance Vite dans le terminal du projet pour en savoir plus. Le panneau ne transmet pas les journaux bruts du processus. |
| L’agent ne peut pas piloter le serveur | Vérifie le rôle de l’agent dans la session et son autorisation de travail (**Work**) sur **Cet appareil**. |

## Outils pour les agents

Type d’objet : `edikabe.vite.server`. Dans Code Mode, utilise le préfixe `edikabe__vite__server__`. Exemple dans une session de développement locale :

```js
const panel = await tools.edikabe__vite__server__make({ lan: false, port: 0 });
await tools.pi__things__workspace__open(panel);
await tools.edikabe__vite__server__start(panel);
return await tools.edikabe__vite__server__status(panel);
```

| Outil | Paramètres | Résultat |
| --- | --- | --- |
| `make` | `folder?`, `port?`, `lan?`, `binding?` | Renvoie `{ thing }` sans démarrer Vite. |
| `configure` | `thing`, `folder?`, `port?`, `lan?`, `binding?` | Ne modifie que les réglages fournis, serveur arrêté. |
| `networks` | `thing` | Liste les adresses privées actuelles et leurs identifiants de liaison exacts. Nécessite l’accès à l’appareil. |
| `status` | `thing` | Renvoie `{ config: { folder, port, lan, binding?, script? }, status: { phase, url, lanUrl, detail } }`. |
| `start`, `restart`, `stop` | `thing` | Commandent uniquement le processus de ce panneau. |

Les nouveaux panneaux démarrés avec les outils de l’agent utilisent Vite directement. Choisis un profil dans le panneau pour l’enregistrer et le réutiliser aux prochains démarrages et redémarrages.

Pour partager un panneau arrêté, appelle `networks`, puis `configure` avec `lan: true` et l’identifiant `binding` choisi. Utilise `lan: false` pour effacer ce choix.

Après une commande, vérifie `status.phase` : `idle`, `starting`, `running`, `stopping` ou `error`. `status.url` indique le port réellement utilisé. `config.port` conserve le port préféré, même si un autre port a été attribué.

## Développement

Consulte le [guide de contribution](CONTRIBUTING.fr.md) pour configurer le SDK local et lancer les tests. Les notes de version figurent dans le [journal des modifications](CHANGELOG.md).
