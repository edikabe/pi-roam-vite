[← README](../README.fr.md) · [English](guide.md) · [Outils pour les agents](tools.fr.md)

# Guide Vite Dev Server

[Alto](#essayer-alto) · [Détection](#détection-automatique) · [Liens du chat](#ouvrir-un-lien-du-chat) · [Réglages](#configurer-un-projet) · [Profils](#profils-de-lancement) · [Téléphone](#aperçu-sur-téléphone-ou-tablette) · [Suggestions IA](#suggestions-ia) · [Barre latérale](#état-dans-la-barre-latérale) · [Dépannage](#dépannage) · [Mises à jour](#mises-à-jour)

## Essayer Alto

1. Dans un panneau à l’arrêt, clique sur **Essayer Alto**. Laisse **Dossier du projet** tel quel : la démo n’utilise pas ce dossier.
2. Passe en **Vue de nuit** ou clique sur **Voir le parcours** pour ouvrir la fiche de la randonnée.
3. Clique sur **Sélectionner une zone** pour [annoter l’aperçu](#annoter-et-envoyer-une-zone-de-laperçu), ou essaie le [partage sur téléphone](#aperçu-sur-téléphone-ou-tablette).

Le plugin lance sa propre version de Vite sur une copie temporaire d’Alto. Le port est automatique et le partage désactivé au départ. **Relancer** conserve les fichiers de la copie. **Arrêter** les supprime et rétablit tes réglages.

Pour **garder tes modifications**, copie le dossier `example/` du dépôt dans ton espace de travail. Installe ses dépendances avec `npm install` dans cette copie, puis ouvre-la comme un [projet Vite](#configurer-un-projet). Choisis `dev` pour le jour ou `dev:night` pour la nuit.

![Panneau Vite avec l’aperçu du projet de démonstration Alto, la sélection de zone et les suggestions IA](screenshots/preview-fr.png)

## Détection automatique

Dans la conversation principale d’une session Coding, repère le petit **éclair** près d’**Envoyer**. Pour ajouter un panneau, tu dois pouvoir en créer et utiliser cet appareil. Sur téléphone, si la barre est pleine, regarde dans **Plus**. Clique sur l’éclair (**Ajouter le panneau Vite**) pour ouvrir le panneau sur le dossier de la session, serveur arrêté, port automatique et partage désactivé.

Survole l’éclair ou sélectionne-le avec **Tab** pour voir son libellé. Après l’ajout, le même bouton indique **Ouvrir le panneau Vite**. Clique dessus pour rouvrir le premier panneau accessible de la discussion, sans doublon ni redémarrage. Tu peux aussi passer par **+**.

Le plugin vérifie le dossier local de la session à l’ouverture, après un changement de dossier ou une réponse de l’agent. Il recherche un fichier `vite.config.{js,ts,mjs,mts,cjs,cts}`, une dépendance directe à Vite ou un script commençant par une commande Vite dans `package.json` (1 Mio maximum). Il n’exécute aucun script, ne charge pas la configuration et n’envoie pas le manifeste au navigateur ni à un modèle. Il n’explore ni les parents ni les sous-dossiers. Dans un monorepo, choisis le dossier de l’application comme emplacement de la session ou ouvre un panneau manuellement.

## Dossier de discussion

Un panneau créé avec l’éclair du chat suit sa propre discussion, même si tu l’ouvres depuis une autre. À l’ouverture, dès que le dossier change et avant le démarrage, Vite vérifie le dossier local de la discussion et affiche sa branche Git si elle est disponible. Choisis **Fixer ce dossier** pour un sous-dossier ou un projet fixe. Les anciens panneaux gardent leur dossier enregistré tant que tu ne choisis pas **Suivre le dossier de discussion**.

Si le dossier change pendant que Vite tourne, compare les deux chemins. **Conserver le serveur** le laisse tourner. **Arrêter et changer de dossier** arrête uniquement cette instance et laisse le nouveau projet à l’arrêt. Le port préféré est conservé, mais pas le profil de lancement ni le partage réseau de l’ancien projet. Vérifie le projet avant de redémarrer. Si la discussion est distante ou qu’aucun projet Vite local n’est détecté, choisis un dossier manuellement.

## Ouvrir un lien du chat

Dans Coding, clique sur un lien comme `http://localhost:5173/produits/42?tri=prix#avis`. Si tu as accès au panneau Vite qui sert ce projet sur ce port, Pi ouvre ou remet au premier plan ce panneau sur `/produits/42?tri=prix#avis`, même s’il appartient à une autre discussion du projet. Hors projet, seuls les panneaux de la discussion comptent. Aucun nouveau panneau ni serveur n’est créé.

**Actualiser** recharge la page demandée. **Retour à la page de départ** rétablit l’adresse du profil de lancement. Le lien ne modifie que ton aperçu : le profil, l’adresse réseau et l’aperçu des autres ne changent pas. L’arrêt du serveur efface ce choix. L’application doit savoir afficher le chemin demandé.

Le raccourci fonctionne avec ou sans Prism quand tu utilises Pi en local. Il reconnaît les liens HTTP vers `127.0.0.1` ou `localhost` sur le port **réel**. Si le serveur est arrêté ou le port différent, le lien garde son comportement habituel, tout comme les liens réseau, les téléchargements, les clics avec une touche de modification et le clic droit. Les actions de la [barre du panneau et de la liste des serveurs](#ouvrir-un-projet-dans-prism) restent disponibles.

## Configurer un projet

Arrête le serveur pour afficher les réglages. Le formulaire regroupe le dossier, le profil de lancement, le port et le partage réseau. Modifie les réglages, puis clique sur **Démarrer Vite** pour enregistrer et démarrer en une étape. Les réglages appartiennent au panneau, pas au dépôt du projet.

| Réglage | Par défaut | Options |
| --- | --- | --- |
| Dossier du projet | Dossier de la session à la création | Chemin absolu vers un projet local. Si le suivi est actif, le panneau à l’arrêt change de dossier automatiquement. |
| Port préféré | Automatique (`0`) | Le panneau essaie `5173` ou le port choisi, puis les suivants. Après `5192`, il reprend à `5173` sans tester deux fois le même port. Chaque redémarrage réessaie le port préféré en premier. |
| Partage réseau | Désactivé | Adresse locale (`127.0.0.1`) et une adresse IPv4 privée si le partage est activé. |

Fermer le panneau ne coupe pas le serveur. Pour l’arrêter, clique sur **Arrêter**. Supprimer le panneau ou décharger le plugin arrête aussi le serveur.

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

## Ouvrir un projet dans Prism

Avec [Prism](https://github.com/edikabe/pi-roam-prism) 0.3.0 ou une version ultérieure et les îlots activés, clique sur l’adresse locale de l’aperçu ou de la liste des serveurs dans une discussion Coding. Une nouvelle vue Vite s’ouvre sans démarrer de serveur supplémentaire. Un clic droit permet de diviser le panneau source à droite ou en dessous, ou d’ouvrir le projet dans le navigateur. Le panneau d’origine conserve les commandes et les outils d’annotation. Arrêter Vite déconnecte tous ses aperçus.

Ouvre Pi en local dans une fenêtre d’au moins 1 024 px de large, avec une souris ou un trackpad comme pointeur principal. Sans Prism, en mode Focus ou sur un appareil principalement tactile, le lien garde son comportement habituel. Les liens réseau, les QR codes et **Ouvrir dans le navigateur** ne passent jamais par les îlots.

## Aperçu sur téléphone ou tablette

> Vite exécute le code du projet sur la machine qui héberge Pi. Le partage sur le réseau local peut exposer les sources sans authentification. Lis les [consignes de sécurité](SECURITY.fr.md) avant de partager un serveur.

Coche **Ouvrir sur le réseau** avant ou après le démarrage. Vite reste sur `127.0.0.1`. Sur la machine hôte, clique sur **QR code** à côté de **Copier le lien**. Le code est généré localement pour la seule URL réseau. Pendant une sélection, les commandes réseau disparaissent sans interrompre le partage. Décoche la case pour déconnecter immédiatement les clients réseau sans redémarrer Vite.

Les pages Pi ouvertes via localhost ou une adresse de bouclage intègrent l’aperçu local. Avec les autres adresses, le panneau affiche un code QR et **Ouvrir dans le navigateur** à la place du cadre HTTP. Ouvre le lien sur le même réseau que le serveur. Si tu accèdes à Pi par un nom de domaine depuis la machine qui exécute Vite, tu peux choisir explicitement l’aperçu local.

Le panneau privilégie `en0` (souvent le Wi-Fi sur Mac) ou une interface sans fil `wl*`, puis une interface Ethernet si elle est la seule possible. En cas d’ambiguïté, choisis une adresse. Les VPN ne sont pas sélectionnés automatiquement. Le panneau revérifie l’interface et l’IP enregistrées au démarrage. Si l’adresse a changé, décoche puis recoche la case pour choisir à nouveau.

## Annoter et envoyer une zone de l’aperçu

1. Ouvre l’aperçu intégré à côté d’une seule conversation en mode agent avec les pièces jointes activées. Clique sur **Sélectionner une zone**, puis trace un rectangle. L’image se fige sur place ; l’application continue de tourner derrière.
2. Ajuste un coin ou retrace la zone. Choisis **Flèche**, **Cercle** ou **Rectangle**, puis fais glisser le pointeur dans la sélection ou touche l’endroit à marquer. **Annuler le dernier tracé** retire un motif. Échap ou **Annuler** abandonne la capture.
3. Pour rédiger ton propre message, clique sur **Ajouter au brouillon**. Le plugin joint la capture annotée sans modifier ton texte ni envoyer le message. Ajoute ton commentaire, puis envoie le message depuis le chat.

**Seul un clic sur une suggestion déclenche l’envoi immédiat.** Relis ton brouillon avant de cliquer : Pi l’envoie avec la consigne affichée et le PNG annoté dès que le transfert est terminé.

La CLI de Vite charge une configuration de développement temporaire en dehors du projet. Elle reprend la configuration d’origine et ajoute un petit script à l’aperçu. Sur demande, celui-ci utilise `html2canvas-pro` fourni par le plugin pour reproduire localement la partie visible de la page. Aucun fichier à modifier ni dépendance à installer dans le projet. Certains styles, ressources externes, cadres intégrés et scènes WebGL peuvent être absents ou différer de l’original. Vérifie l’aperçu figé avant de confirmer.

### Suggestions IA

Quand **Suggestions IA** est coché (par défaut), une courte pause après le tracé ou l’ajustement d’une zone ou d’une annotation lance l’analyse **avant validation**. Le modèle choisi dans la conversation principale reçoit la zone annotée réduite (576 px maximum sur le grand côté), la position relative des marques, le nom du dossier du projet et le profil de lancement, avec les consignes et la langue de réponse. Aucun chemin complet, fichier source ou historique du chat. Un fournisseur distant peut facturer chaque analyse. Décoche l’option **avant de tracer la zone** pour une capture sans analyse. Annuler ne rappelle pas une image déjà transmise.

L’indicateur passe de **Préparation de la sélection…** à **Analyse IA en cours…** et affiche le nom du modèle choisi. Tu peux ajouter la capture au brouillon sans attendre les suggestions.

La pointe de la flèche ou le centre du dernier motif indique la cible. Les suggestions peuvent proposer d’ajouter, modifier ou supprimer un objet précis, d’améliorer une interface ou d’examiner un bug possible. Le plugin ne change jamais de modèle. Après un changement de modèle, retrace la zone pour utiliser le nouveau.

## État dans la barre latérale

Dès qu’une discussion a un panneau Vite, un **éclair vide** apparaît à droite du titre, juste avant l’heure ou le menu. Il devient **vert plein** quand le serveur tourne, **orange** pendant le démarrage ou l’arrêt et **rouge** en cas d’erreur. Après un arrêt normal, il redevient vide. Survole-le pour voir l’état et, si Vite tourne, le port. S’il y a plusieurs panneaux, un seul éclair indique en priorité les serveurs actifs. Il redevient vide une fois tous les serveurs arrêtés.

L’indicateur suit les panneaux que tu peux lire, même si leur onglet est fermé. Il ne suit pas les serveurs lancés dans un terminal. Sous Pi Roam 1.10, seuls les propriétaires peuvent lister les panneaux de plusieurs discussions. La version 1.12 vérifie les droits de chaque lecteur.

Pour masquer les éclairs, ouvre **ton nom → Vos préférences → Vite** et désactive **Afficher l’état du serveur dans la barre latérale**. Ce choix ne concerne que toi. Tes serveurs continuent de fonctionner.

## Tableau de bord Vite

Clique sur **Serveurs** dans un panneau Vite ou demande « Crée un tableau de bord Vite et ouvre-le à côté du chat ». Lorsqu’il est visible, il s’actualise toutes les trois secondes. Il liste les serveurs démarrés par le plugin dans les sessions où tu peux lire le panneau d’origine, pas les processus lancés manuellement dans un terminal.

Chaque fiche indique le dossier, le profil, le port réel, la durée de fonctionnement et le partage. Ouvre le panneau d’origine ou suis le lien de l’aperçu. **QR code** est disponible pour les serveurs partagés. Avec les droits de contrôle et l’accès à l’appareil, tu peux relancer ou arrêter chaque serveur. **Tout arrêter** demande confirmation et cible seulement les instances listées, jamais un processus démarré ou relancé entre-temps. Fermer le tableau de bord n’arrête rien.

## Compatibilité

- Testé sous macOS avec Pi Roam 1.10.0, Node.js 26.15.1 et Vite 8.4.5. Le plugin utilise `pi.environments` et **Cet appareil**, pas une machine SSH.
- Installe une version de Node compatible avec la version de Vite de ton projet. Le plugin cherche `node` dans `~/.local/share/mise/installs/node/latest/bin`, `/opt/homebrew/bin`, `/usr/local/bin` et `/usr/bin`, dans cet ordre. Le Node intégré à l’application Mac peut refuser des dépendances natives, d’où l’utilisation d’une installation distincte.
- Le plugin lance directement `node_modules/vite/bin/vite.js` depuis le projet choisi et remonte les dossiers parents pour les monorepos. Il n’installe pas de dépendances et n’exécute pas de script npm `dev`. Les projets nécessitant un serveur personnalisé, HTTPS ou des variables propres au shell peuvent se comporter différemment.

**Langue :** le panneau suit la langue de Pi Roam. Il prend en charge le français et l’anglais et revient à l’anglais pour les autres langues. Changer de langue ne redémarre pas Vite et ne modifie pas le projet. Les noms de scripts, chemins, numéros de port, adresses et contenus de l’application restent tels que le projet ou la machine les fournit.

## Dépannage

| Symptôme | Solution à essayer |
| --- | --- |
| Le lien direct fonctionne, mais l’aperçu reste vide après l’installation | Recharge **la page Pi** (`⌘ R` sur Mac), pas seulement l’aperçu. La page doit récupérer la nouvelle politique de sécurité du contenu. |
| Pas d’aperçu intégré sur le téléphone | C’est normal. Utilise **Ouvrir dans le navigateur** sur le même réseau. |
| Un script manque ou est désactivé | Vérifie que le nom est `dev` ou commence par `dev:` et que la commande correspond à un [profil pris en charge](#profils-de-lancement). Arrête Vite pour changer de profil. |
| Vite introuvable | Vérifie le dossier et installe les dépendances avec le gestionnaire de paquets du projet. |
| Le serveur ne démarre pas | Vérifie le port et la version de Node. Lance Vite dans le terminal du projet pour en savoir plus. Le panneau ne transmet pas les journaux bruts du processus. |
| L’agent ne peut pas piloter le serveur | Vérifie le rôle de l’agent dans la session et son autorisation de travail (**Work**) sur **Cet appareil**. |

## Mises à jour

**Passage à la version 1.4.0 :** arrête les serveurs actifs avant la mise à jour et relance-les ensuite. Les panneaux existants gardent leur dossier. Choisis **Suivre le dossier de discussion** pour activer le suivi en direct.

**Passage à la version 1.3.0 :** arrête les serveurs Vite actifs avant la mise à jour et relance-les ensuite. Les panneaux conservent leurs réglages. L’[indicateur de la barre latérale](#état-dans-la-barre-latérale) est activé par défaut. Le masquer laisse le [raccourci du chat](#détection-automatique) disponible.

**Passage à la version 1.2.0 :** arrête les serveurs Vite actifs avant la mise à jour et relance-les ensuite. Aucune migration des projets ou des réglages n’est nécessaire. Pour utiliser les îlots, mets Prism à jour vers la version 0.3.0 ou ultérieure, recharge Pi et active les îlots.

**Passage à la version 1.1.0 :** arrête les serveurs Vite actifs, mets le plugin à jour dans Pi Roam, puis relance les serveurs. Les panneaux conservent leurs réglages. Le plugin fournit désormais Vite pour Alto. Tu n’as rien à installer ni à mettre à jour dans tes propres projets. **Ajouter au brouillon** remplace **Envoyer** pour te laisser vérifier la capture avant l’envoi.

**Depuis une version antérieure à la 1.0.0 :** les **Suggestions IA**, activées par défaut, font analyser la zone par le modèle de la conversation avant validation. Désactive-les avant de sélectionner un contenu sensible.

**Mise à jour depuis la version 0.3 :** les panneaux existants conservent leur dossier et leur port, mais démarrent en mode local uniquement. Sélectionne à nouveau une adresse pour partager. Recharge la page Pi une fois pour actualiser les autorisations d’intégration de l’aperçu.

**Mise à jour depuis la version 0.2 :** l’identifiant du plugin a changé en 0.3. Avant de mettre à jour, note le dossier, le port et le réglage de partage de chaque panneau, puis arrête son serveur. Installe le nouveau plugin et recrée les panneaux. Le nouvel identifiant ne récupère pas automatiquement les objets existants. Consulte le [journal des modifications](../CHANGELOG.md).
