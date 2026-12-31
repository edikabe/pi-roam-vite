# Sécurité

[English](SECURITY.md) · Français

## Modèle de confiance

Ce plugin est destiné **au développement local de projets de confiance**, pas à l’hébergement public ni à l’isolation de code inconnu. Installer un plugin Pi Roam donne à son code serveur accès à la machine Pi. Vérifiez les sources avant installation et utilisez une révision connue si nécessaire.

- **Détection.** Seule une personne disposant de Send dans la session et de Use sur cet appareil peut demander la détection. Le serveur vérifie l’emplacement de la session et ne renvoie qu’un oui ou un non. Il vérifie les noms de fichiers et lit un fichier ordinaire `package.json` de 1 Mio maximum, sans charger de configuration ni exécuter de code. Un projet détecté n’est **pas** nécessairement fiable.
- **Exécution.** Vite, sa configuration, ses extensions et ses dépendances s’exécutent avec les droits du compte qui lance Pi. Le plugin utilise des arguments séparés sans shell et limite les variables transmises au processus, mais ce n’est pas un bac à sable. Le projet peut lire les fichiers accessibles à ce compte, y compris les `.env`. Vérifiez aussi les dépendances des dossiers parents dans un monorepo.
- **Autorisations.** La Thing prévoit le rôle Editor pour la lecture et les commandes. La création et les commandes vérifient en plus l’accès à la machine locale : Use pour une personne, Work pour un agent. Le dossier, le mode réseau et l’URL sont visibles aux lecteurs autorisés. Vérifiez ces paramètres avant tout démarrage, surtout dans une session partagée.
- **Tableau de bord.** Le tableau de bord ne donne pas accès à d’autres projets. Chaque actualisation vérifie les droits de lecture à l’emplacement actuel du panneau d’origine. Les droits de contrôle et d’accès à la machine sont vérifiés à chaque arrêt ou redémarrage.
- **Alto.** La démo démarre toujours en local. Son partage réseau ne modifie pas les réglages enregistrés et prend fin à l’arrêt de la démo. La copie temporaire n’est pas un bac à sable. N’y ajoutez pas de secrets.
- **Réseau.** La boucle locale est le réglage initial. Avec le partage activé, toute personne pouvant joindre le port peut accéder au serveur HTTP et potentiellement aux sources. Ne publiez pas ce port sur Internet. Vite écoute en boucle locale. Un relais TCP sur une seule IPv4 privée transmet les flux HTTP et WebSocket sur le même port. Pour un projet ordinaire, l’interface et l’IPv4 choisies sont conservées après arrêt et vérifiées à chaque démarrage. Lier le service à une IP ne remplace pas un pare-feu : le routage, les VPN et les proxys inverses peuvent rendre cette adresse accessible. Le plugin ne contrôle pas les autres services ou proxys lancés par la configuration du projet.
- **Suggestions IA.** Activées par défaut. Avant validation, chaque sélection ou annotation stabilisée peut transmettre l’image recadrée et annotée, la position relative des marques, le nom du projet et le profil au fournisseur choisi. Désactive les suggestions avant de sélectionner un contenu sensible. Relis le texte généré avant l’envoi.
- **Captures.** **Ajouter au brouillon** joint l’image sans envoyer de message. Cliquer sur une suggestion envoie immédiatement la consigne, l’image annotée et ton brouillon. Relis le texte et vérifie les pièces jointes avant de cliquer. Les annotations ne masquent pas les données sensibles.
- **Aperçu.** Pi autorise les cadres HTTP sur les ports 5173–5192 de la boucle locale et de l’IPv4 privée détectée. L’iframe autorise les scripts et conserve l’origine de Vite pour les modules et le rechargement à chaud. Ce n’est pas une protection contre un projet malveillant. Évitez les données sensibles dans les profils de navigateur utilisés pour tester.
- **Journaux.** Le plugin n’envoie pas les flux stdout/stderr du projet à la Thing. Cela ne filtre pas ce que le site affiche lui-même, notamment les erreurs de l’overlay Vite.

## Signaler un problème

Utilisez **Security → Report a vulnerability** sur GitHub si disponible. Sinon, ouvrez une issue demandant un canal privé sans y joindre de détails sensibles. Ne publiez jamais de jetons, cookies, fichiers `.env`, journaux complets ou chemins personnels.
