# 0006 - Icônes des séries sans Dofus

- Date : 2026-12-01
- Statut : validée par le client
- Ticket : aucun

## Contexte

308 séries sur 334 affichaient une pastille neutre faute d'icône. Des icônes réelles ont été proposées au client, par source.

## Décision

Réponse du client : « je valide tout ».

- Les 4 guides Duffus sans Dofus prennent la vignette de leur carte sur `duffus.fr/guides`.
- Les 26 guides avec Dofus gardent l'icône DofusDB de leur Dofus.
- L'Île de Nowel prend l'image du sapin de la page dofuspourlesnoobs.
- Les 259 séries de succès prennent l'icône DofusDB du succès.
- Les 44 catégories de quêtes gardent la pastille neutre.

## Conséquences

- Nouveau relevé `data/sources/<version>/series-icons.txt`, lu par `import:build`.
- `import:assets` télécharge ces icônes une fois, en WebP, dans `public/catalog/series/`. L'application ne fait aucun appel réseau pour les afficher.
- Le champ `iconUrl` du catalogue est remplacé par `icon` (chemin local) et `iconSource` (URL d'origine, utilisée seulement par l'import).
