# Sources du domaine

Constats initiaux du 2026-12-01, revérifiés le même jour par le ticket T1 (`docs/sources-check.md`).

## DofusDB — API publique https://api.dofusdb.fr

- `/version` : version du jeu (3.7.14.18 au 2026-12-01).
- `/quests` (1 984) : `id`, `categoryId`, `slug.fr`, `name`, `levelMin`, `levelMax`, `stepIds`, `startPosition[]{mapId,npcId}`, `startCriterion`, `need.quests`, `isEvent`, `repeatType`, `isDungeonQuest`.
  - `repeatType`, sens donné par le client le 2026-12-02 : 1 = journalière, 2 = hebdomadaire, 3 = Almanax (une fois par an), -1 = délai spécial (déduction du client). 0 = non répétable (hypothèse du code).
- `/quest-categories` (44) : `questIds`, `name`.
- `/quest-steps` (2 233) : `questId`, `objectiveIds`, `name`, `description`, `optimalLevel`.
- `/quest-objectives` (15 595) :
  - champs : `stepId`, `typeId`, `mapId`, `coords{x,y}` ou null, `parameters`, `text` ;
  - le texte contient des marqueurs `{npc,ID}`, `{item,ID}`, `{monster,ID}`, `{map,ID}` et `{subarea,ID}`.
- `/quest-objective-types` (18) : libellés des types d'objectifs.
- `/npcs`, `/monsters`, `/items` : noms. Pour `/items`, aussi `iconId` et `typeId` ; le type 23 désigne les Dofus.
- `/map-positions` (15 470) : `posX`, `posY`, `subAreaId`. Images sur `https://api.dofusdb.fr/img/maps/<échelle>/<id>.jpg`.
- `/subareas`, `/areas` : noms des sous-zones et des zones.
- `/achievements` (2 777), `/achievement-categories` (134).
- `/achievement-objectives` (8 936) : `criterion`. Le lien succès → quêtes passe par le critère `Qf=<id de quête>`, vérifié en T1.

## duffus.fr

- Application JavaScript adossée à Supabase.
- `robots.txt` autorise tout sauf `/admin/queststudio`.
- 30 guides en `/guide/<slug>`, chaque guide en chapitres regroupés (« Prérequis », « Quêtes du Dofus »…).
- Les quêtes ont un lien `/quete/<slug>`, ou un lien vers un autre site.
- Le slug Duffus est le `slug.fr` de DofusDB en minuscules, sans accents ni apostrophes, avec des tirets. Vérifié sur 627 des 633 liens `/quete/` des guides.
- Lecture uniquement dans Chrome, en lecture seule (procédure dans `docs/import.md`).
- L'auteur a donné son accord pour la réutilisation du contenu.

## dofuspourlesnoobs.com — île de Nowel

- Source donnée par le client le 2026-12-01 : https://www.dofuspourlesnoobs.com/icircle-de-nowel.html
- Lue par une requête HTTP dans le script d'import. Ce choix correspond à l'hypothèse par défaut appliquée en autonomie (point ouvert 3 du plan).
- Lue le 2026-12-01 :
  - intitulés de sections et listes de noms de quêtes avec des liens vers des pages dédiées ;
  - bandeau « Zone ouverte, jusqu'au 06 janvier 2026 » : la page décrit l'édition précédente.
- Icône de la série : image `8166139.png` de la page (attribut `alt` « quête de nowel »), validée par le client le 2026-12-01.

## Icônes des séries

- Validées par le client le 2026-12-01, relevé dans `data/sources/<version>/series-icons.txt`.
- Guides Duffus sans Dofus (Prologue - La Source, Alignement Bonta, Halouine, Saison Émeraude) : vignette de la carte du guide sur `https://duffus.fr/guides`.
- Séries de succès : icône DofusDB du succès, `https://api.dofusdb.fr/img/achievements/<iconId>.png`.
- Catégories de quêtes DofusDB : aucune icône trouvée, pastille neutre.

## dofusdude/dofus3-main

- Non utilisé : les images d'objets sont prises sur DofusDB (`https://api.dofusdb.fr/img/items/<iconId>.png`), qui fournit les mêmes icônes.

## API locale dofus-price-captor

- `GET http://127.0.0.1:8000/api/connected-character` : dernier personnage sélectionné dans le jeu, enregistré ou non dans `dofus-price-captor` ; `server{id,name}`, `character`, `level`, `connected_at`, `observed_at`, `quests[]` avec `quest_id`, `name`, `level`, `category_id`.
- Le 2026-12-01, les 267 `quest_id` lus correspondent à l'`id` DofusDB et au même nom.
- L'API n'envoie pas d'en-tête CORS. L'application l'appelle par le plugin HTTP de Tauri, limité à cette adresse.
