[← README](../README.fr.md) · [English](tools.md) · [Guide](guide.fr.md)

# Outils pour les agents

## Piloter un serveur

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

Pendant la démo Alto, `config` décrit la copie temporaire. `restart` la conserve ; `stop` la supprime et rétablit les réglages enregistrés.

## Lister les serveurs actifs

Type d’objet : `edikabe.vite.dashboard`. Les droits de l’agent peuvent différer des tiens. La liste ne contient que les serveurs auxquels il a accès.

```js
const dashboard = await tools.edikabe__vite__dashboard__make({});
return await tools.edikabe__vite__dashboard__list(dashboard);
```

Dans le tableau `servers`, utilise le champ `thing` de chaque serveur pour le piloter avec les [outils du panneau](#piloter-un-serveur).
