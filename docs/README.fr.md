# Vite Dev Server pour Pi Roam

[English](../README.md) · [Guide](guide.fr.md) · [Autres plugins](https://edikabe.github.io/pi-roam-plugins/)

Affiche ton application Vite à côté du chat. **Sélectionne une zone pour la faire analyser par Pi**, sans quitter l’aperçu.

![Exemple dans le panneau Vite : une flèche pointe le soleil et trois suggestions proposent de le déplacer, de l’agrandir ou d’ajouter un halo.](screenshots/analysis-fr.png)

## Analyser une zone avec Pi

1. Clique sur **Sélectionner une zone** et trace un rectangle dans l’aperçu.
2. Ajoute une **flèche**, un **cercle** ou un **rectangle** pour préciser la cible.
3. Clique sur **Ajouter au brouillon** pour joindre la capture et écrire ton commentaire. Si tu cliques sur une **suggestion**, Pi reçoit aussitôt la consigne, la capture et ton brouillon.

> Par défaut, le modèle de ta conversation analyse la zone **dès la sélection** pour proposer des [suggestions IA](guide.fr.md#suggestions-ia). Désactive-les avant de sélectionner du contenu sensible.

## Démarrage rapide

Dans **Plugins → Ajouter un plugin**, colle cette adresse :

```text
git:github.com/edikabe/pi-roam-vite
```

Recharge Pi Roam. Dans un projet Vite local, clique sur l’éclair ([**Ajouter le panneau Vite**](guide.fr.md#détection-automatique)) près d’**Envoyer**. Le panneau s’ouvre sur le dossier de la session, serveur arrêté. Clique sur le même éclair pour rouvrir le panneau. Tu peux aussi demander à Pi : « Ouvre un panneau Vite à côté du chat. »

- **Pas de projet ?** Clique sur [**Essayer Alto**](guide.fr.md#essayer-alto), puis sur **Sélectionner une zone**. Encadre le soleil et pointe-le avec une flèche. Aucun dossier à choisir ni `npm install` à lancer.
- **Ton propre projet ?** Choisis un dossier local de confiance dont les dépendances sont installées, sélectionne un profil (`dev`, `dev:debug`…) et clique sur **Démarrer Vite**. L’aperçu se met à jour quand tu modifies le code.

**Tu utilises Prism 0.3.0 ou une version ultérieure ?** Clique sur l’adresse locale du projet pour ouvrir un [aperçu dans un nouvel îlot](guide.fr.md#ouvrir-un-projet-dans-prism). Clic droit pour un split ou le navigateur. Prism reste facultatif.

## Tableau de bord Vite

Un [éclair](guide.fr.md#état-dans-la-barre-latérale) repère les discussions qui ont un panneau Vite. Il est vide à l’arrêt et vert plein quand Vite tourne. Survole-le pour voir le port ou masque-le dans **Vos préférences → Vite**.

Ouvre **Serveurs** pour passer d’un projet à l’autre, relancer un serveur ou l’arrêter.

![Deux serveurs Vite avec leurs ports, leurs profils et leurs commandes.](screenshots/servers-fr.png)

- **Port automatique.** Si ton port préféré est pris, le plugin essaie le suivant.
- **Test sur mobile.** Active **Ouvrir sur le réseau**, clique sur **QR code** et scanne-le depuis le même Wi-Fi. Utilise un [réseau de confiance](SECURITY.fr.md) : le partage peut exposer ton code source.

## Pour aller plus loin

[Réglages et profils](guide.fr.md#configurer-un-projet) · [Dépannage](guide.fr.md#dépannage) · [Outils pour les agents](tools.fr.md) · [Contribuer](CONTRIBUTING.fr.md) · [Versions](../CHANGELOG.md) · [Feuille de route](https://github.com/edikabe/pi-roam-vite/blob/main/ROADMAP.md)
