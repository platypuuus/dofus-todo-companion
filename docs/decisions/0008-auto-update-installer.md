# 0008 - Installeur et mise à jour automatique

- Date : 2026-12-01
- Statut : validée par le client
- Ticket : T17 (`docs/plan.md`)

## Contexte

Chaque nouvelle version obligeait l'amie à retélécharger et remplacer l'exécutable portable à la main.

## Décision

Réponse du client : « updater et installer », puis « vasy » pour les hypothèses par défaut proposées :

1. Versions publiées dans les Releases d'un dépôt GitHub public, `platypuuus/dofus-todo-companion`.
2. Au lancement, l'application interroge `github.com` pour savoir si une version plus récente existe. C'est une exception à la règle « l'application n'appelle que `127.0.0.1:8000` ».
3. Installeur NSIS installé pour l'utilisateur, sans droits administrateur.
4. Au lancement, un bandeau « Nouvelle version disponible » propose d'installer. L'installation se fait sans assistant, puis l'application redémarre.

## Conséquences

- Remplace la livraison portable de la décision 0004.
- Plugins Tauri `updater` et `process`. Chaque mise à jour est signée avec la clé `%USERPROFILE%\.tauri\dofus-todo-companion.key`, gardée hors du dépôt. Si cette clé est perdue, l'amie doit réinstaller à la main.
- Publication : `npm run release -- <x.y.z>` (`docs/release.md`).
- Chaque mise à jour télécharge l'installeur complet. La progression reste dans le dossier de données de l'application et n'est pas touchée.
