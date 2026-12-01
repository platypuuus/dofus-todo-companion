# Sources du domaine

Constats du 2026-12-01, fournis par le client. À revérifier avant toute implémentation.

## DofusDB — API publique https://api.dofusdb.fr

- `/quests` (1 984) : `id`, `categoryId`, `slug.fr`, `name`, `levelMin`, `levelMax`, `stepIds`, `startPosition[]{mapId,npcId}`, `startCriterion`, `need.quests`, `isEvent`, avec les `steps` et leurs objectifs intégrés.
- `/quest-categories` (44) : `questIds`, `name`.
- `/quest-steps` (2 233) : `questId`, `objectiveIds`, `name`, `description`, `optimalLevel`.
- `/quest-objectives` (15 595) : `stepId`, `typeId`, `mapId`, `coords{x,y}` ou null, `parameters.parameter0..4`, `text` avec des marqueurs `{npc,ID}` et `{item,ID}`. L'identifiant du PNJ figure dans `parameters` pour certains types d'objectifs.
- `/npcs` : nom, sans position ni image.
- `/map-positions` : `posX`, `posY`, `subAreaId`, et `img` à 4 échelles (URL https://api.dofusdb.fr/img/maps/...).
- `/achievements` (2 777) : `img` (icône), `categoryId`, `objectiveIds`. Le lien succès → quêtes n'est pas confirmé.
- `/achievement-categories` (134) : hiérarchie par `parentId`.

## duffus.fr

- Application JavaScript adossée à Supabase.
- robots.txt autorise tout sauf `/admin/queststudio`.
- 30 guides en `/guide/<slug>`, chaque guide en chapitres (« Prérequis », « Quêtes du Dofus ») listant des quêtes en `/quete/<slug>`.
- Une page de quête donne le pas-à-pas : « Parlez à » un PNJ, coordonnées [x,y], combats.
- Le slug Duffus semble être le `slug.fr` de DofusDB en minuscules, sans accents ni apostrophes, avec des tirets. Vérifié sur une seule quête : DofusDB 1959 → `/quete/on-marche-sur-des-oeufs`.
- Lecture uniquement dans Chrome, en lecture seule.

## dofusdude/dofus3-main

- `quests.json` fournit les mêmes identifiants de quêtes et d'étapes que DofusDB.
- Images d'objets, dont les Dofus.

## dofuspourlesnoobs.com — île de Nowel

- Source donnée par le client le 2026-12-01 : https://www.dofuspourlesnoobs.com/icircle-de-nowel.html
- Lue le 2026-12-01 : intitulés de sections, listes de noms de quêtes avec liens vers des pages dédiées, bandeau « Zone ouverte, jusqu'au 06 janvier 2026 » (édition précédente).

## API locale dofus-price-captor

- `GET http://127.0.0.1:8000/api/quests` : serveur, personnage actif, `observed_at`, `quests[]` avec `quest_id`, `name`, `level`, `category_id`.
