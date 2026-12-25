# Sécurité

[English](SECURITY.md) · Français

## Modèle de confiance

Ce plugin est destiné **au développement local de projets de confiance**, pas à l’hébergement public ni à l’isolation de code inconnu. Installer un plugin Pi Roam donne à son code serveur accès à la machine Pi. Vérifiez les sources avant installation et utilisez une révision connue si nécessaire.

- **Exécution.** Vite, sa configuration, ses extensions et ses dépendances s’exécutent avec les droits du compte qui lance Pi. Le plugin utilise des arguments séparés sans shell et limite les variables transmises au processus, mais ce n’est pas un bac à sable. Le projet peut lire les fichiers accessibles à ce compte, y compris les `.env`. Vérifiez aussi les dépendances des dossiers parents dans un monorepo.
- **Autorisations.** La Thing prévoit le rôle Editor pour la lecture et les commandes. La création et les commandes vérifient en plus l’accès à la machine locale : Use pour une personne, Work pour un agent. Le dossier, le mode réseau et l’URL sont visibles aux lecteurs autorisés. Vérifiez ces paramètres avant tout démarrage, surtout dans une session partagée.
- **Tableau de bord.** Le tableau de bord ne donne pas accès à d’autres projets. Chaque actualisation vérifie les droits de lecture à l’emplacement actuel du panneau d’origine. Les droits de contrôle et d’accès à la machine sont vérifiés à chaque arrêt ou redémarrage.
- **Réseau.** La boucle locale est le réglage initial. Avec le partage activé, toute personne pouvant joindre le port peut accéder au serveur HTTP et potentiellement aux sources. Ne publiez pas ce port sur Internet. Vite écoute en boucle locale. Un relais TCP sur une seule IPv4 privée transmet les flux HTTP et WebSocket sur le même port. L’interface et l’IPv4 choisies sont conservées après arrêt et vérifiées à chaque démarrage. Lier le service à une IP ne remplace pas un pare-feu : le routage, les VPN et les proxys inverses peuvent rendre cette adresse accessible. Le plugin ne contrôle pas les autres services ou proxys lancés par la configuration du projet.
- **Captures.** Vérifie la sélection avant validation. Dès l’ajout au brouillon, Pi transfère la pièce jointe, avant même l’envoi du message. Ne sélectionne que le contenu à partager.
- **Aperçu.** Pi autorise les cadres HTTP sur les ports 5173–5192 de la boucle locale et de l’IPv4 privée détectée. L’iframe autorise les scripts et conserve l’origine de Vite pour les modules et le rechargement à chaud. Ce n’est pas une protection contre un projet malveillant. Évitez les données sensibles dans les profils de navigateur utilisés pour tester.
- **Journaux.** Le plugin n’envoie pas les flux stdout/stderr du projet à la Thing. Cela ne filtre pas ce que le site affiche lui-même, notamment les erreurs de l’overlay Vite.

## Signaler un problème

Utilisez **Security → Report a vulnerability** sur GitHub si disponible. Sinon, ouvrez une issue demandant un canal privé sans y joindre de détails sensibles. Ne publiez jamais de jetons, cookies, fichiers `.env`, journaux complets ou chemins personnels.
