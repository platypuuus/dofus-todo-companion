# Plan

Rédigé par `/harness:kickoff` après les réponses du client le 2026-12-01. Aucun code.

## Réponses du client

| # | Question | Réponse |
|---|----------|---------|
| 1 | « DDG » désigne-t-il le guide Duffus `/guide/dofus-des-glaces` ? | « oui » |
| 2 | Source de la série « île de Novel » ? | « https://www.dofuspourlesnoobs.com/icircle-de-nowel.html » |
| 3 | Lecture des 30 guides Duffus dans Chrome à chaque import, ou une seule fois ? | « défaut » : à chaque import |
| 4 | Outil de suivi : Trello ou aucun ? | « aucun » |
| 5 | Format d'installation : MSI ou exécutable portable ? | « executable portable » |
| 6 | Échantillon de vérification du lien succès → quêtes ? | « defaut » : 20 succès tirés au hasard |
| 7 | Basculer automatiquement sur le profil du personnage actif de l'API ? | « non » |
| 8 | Raccourcis `Ctrl+Alt+D` (mode mini) et `Ctrl+Alt+F` (premier plan) ? | « oui » |

Choix validés avant la phase 2 : voir `CLAUDE.md`, section « Choix validés par le client », et `docs/decisions/`.

Conséquences des réponses :

- Réponse 1 : la série « DDG » est le guide Duffus `/guide/dofus-des-glaces`, l'un des 30 guides lus. T1 et T4 le contrôlent en priorité.
- Réponse 2 : la page dofuspourlesnoobs.com devient une quatrième source. Lue le 2026-12-01 : titres de sections, listes de noms de quêtes avec liens vers des pages dédiées, bandeau indiquant une ouverture de zone « jusqu'au 06 janvier 2026 ». Le contenu est donc celui de l'édition précédente et doit être relu à chaque import.
- Réponse 4 : pas de tableau. La liste ordonnée des tickets de ce plan sert de backlog. `tracker.type` reste `none`.
- Réponse 7 : le profil se choisit à la main. Le cochage automatique ne s'applique que si le couple serveur et personnage renvoyé par l'API correspond à celui associé au profil sélectionné. Sinon, un bandeau signale l'écart et rien n'est coché. Si aucun personnage n'est associé au profil, rien n'est coché automatiquement et aucun bandeau n'est affiché.

## Architecture des dossiers

```
dofus-todo-companion/
  src/                         interface React + TypeScript
    app/                       mise en page, navigation, état global
    features/
      catalog/                 choix des séries, séries personnelles
      progress/                anneaux, parcours par chapitre
      todo/                    « À faire maintenant », filtres, motifs de blocage
      quest/                   fiche de quête, étapes, objectifs, PNJ
      tracking/                cochage, notes, historique du jour, export/import
      profiles/                profils et personnage associé
      mini/                    mode mini
      settings/                animations, raccourcis
    collector/                 client de l'API locale 127.0.0.1:8000
    storage/                   accès SQLite, migrations
    catalog-loader/            lecture du catalogue versionné
    visuals/                   fond animé, socle et halo, particules canvas
  src-tauri/                   fenêtre, premier plan, raccourcis globaux, plugin SQL, ouverture des liens
  tools/import/                script d'import lancé à la main
  data/
    sources/<version>/         lectures brutes : guides Duffus, page Nowel, rapports de rapprochement
    catalog/<version>/         catalogue consolidé + icônes + miniatures de cartes
  tests/
    fixtures/                  fichiers moc_*
  docs/
    plan.md, sources.md, sources-check.md, decisions/
```

## Modèle de données

### Catalogue (lecture seule, produit par l'import, versionné avec la version du jeu)

- `Quest` : `id`, `slug`, `name`, `categoryId`, `levelMin`, `levelMax`, `isEvent`, `prerequisiteQuestIds` (de `need.quests`), `startCriterion` (brut), `starts[]` (`npcId`, `mapId`, de `startPosition[]`), `stepIds` ordonnés, `duffusSlug` ou null. Origine : DofusDB `/quests`, rapprochement Duffus.
- `Step` : `id`, `questId`, `order`, `name`, `description`, `optimalLevel`, `objectiveIds`. Origine : `/quest-steps`.
- `Objective` : `id`, `stepId`, `typeId`, `text` avec les marqueurs `{npc,ID}` et `{item,ID}` remplacés par les noms, `mapId` ou null, `coords` ou null, `npcId` ou null. Origine : `/quest-objectives`, `/npcs`. Les `typeId` qui portent un PNJ dans `parameters` sont listés en T1. Un nom introuvable reste affiché sous forme d'identifiant brut.
- `Npc` : `id`, `name`. Origine : `/npcs`.
- `Map` : `id`, `posX`, `posY`, `subAreaId`, `imageFile` (une seule échelle, cartes référencées uniquement). Origine : `/map-positions`.
- `Item` : `id`, `name`, `iconFile`. Origine : images d'objets dofusdude ; source des noms (point d'accès DofusDB des objets) à vérifier en T1.
- `SubArea` : `id`, `name`. Source à vérifier en T1 ; à défaut, le filtre affiche l'identifiant brut.
- `Series` : `id`, `kind` (`duffus_guide`, `dofusdb_category`, `achievement`, `nowel_page`), `name`, `sourceUrl`, `iconFile` ou null, `dofusItemId` ou null (rempli seulement depuis une correspondance fournie par le client ou lue dans une source), `chapters[]` (`title`, `questIds[]` ordonnés). Les séries `achievement` ne sont produites que si le ticket T1 confirme le lien.
- `UnmatchedEntry` : `seriesId`, `rawLabel`, `rawUrl`, `reason`. Remis au client, jamais complété à la main sans sa réponse.
- `CatalogMeta` : `gameVersion`, `importedAt`, sources et dates de lecture.

### Données de l'utilisatrice (SQLite local)

- `Profile` : `id`, `name`, `characterServer` et `characterName` ou null (lien avec l'API), `characterLevel` saisi à la main, `createdAt`.
- `FollowedSeries` : `profileId`, `seriesId`, `manualPriority`, `addedAt`.
- `CustomSeries` : `id`, `profileId`, `name` ; `CustomSeriesQuest` : `customSeriesId`, `questId`, `position`.
- `QuestState` : `profileId`, `questId`, `status` (`todo`, `in_progress`, `done`), `source` (`collector`, `manual`), `updatedAt`.
- `StepState` : `profileId`, `stepId`, `doneAt`.
- `Note` : `profileId`, `targetKind` (`quest`, `step`, `series`), `targetId`, `text`, `updatedAt`.
- `HistoryEvent` : `profileId`, `at`, `kind` (étape cochée, quête terminée, série ajoutée), `refId`. L'historique du jour en est un filtre.
- `CollectorSnapshot` : `observedAt`, `server`, `character`, `questIds`, `receivedAt`.
- `Settings` : `animationsEnabled`, `miniMode` (position, taille), `alwaysOnTop`, raccourcis.
- Export/import JSON : tous les objets ci-dessus pour un ou tous les profils, avec `schemaVersion` et `gameVersion`.

## Script d'import

L'import a lieu une fois par version du jeu et c'est le seul moment où le réseau est utilisé. Il se fait en deux temps.

Temps 1, lecture des guides Duffus par l'agent dans Chrome, en lecture seule, à chaque import :

- lecture des 30 pages `/guide/<slug>` ;
- relevé des titres de chapitres et des slugs `/quete/<slug>` dans l'ordre ;
- écriture dans `data/sources/<version>/duffus-guides.json`.

Un script ne peut pas piloter Chrome : ce temps est une procédure documentée, pas une commande.

Temps 2, script `tools/import` lancé à la main :

1. DofusDB : pagination complète des points d'accès listés dans `docs/sources.md`, écriture des fichiers bruts.
2. Île de Nowel : lecture de la page dofuspourlesnoobs.com, sous réserve du point ouvert 3. Extraction des noms de quêtes sous leurs intitulés de sections, qui deviennent des chapitres. Écriture dans `data/sources/<version>/nowel.json`.
3. Rapprochement :
   - le fichier `duffus-guides.json` du temps 1 est lu ;
   - les slugs Duffus sont rapprochés du `slug.fr` DofusDB normalisé ;
   - les noms de quêtes Nowel sont rapprochés du `name` DofusDB normalisé ;
   - les entrées non rapprochées sont listées dans un rapport remis au client.
4. Consolidation du catalogue, puis téléchargement unique des icônes, des images d'objets dofusdude et des miniatures des cartes référencées.
5. Contrôles :
   - nombre d'éléments par source, identifiants orphelins, homonymes ;
   - un contrôle en échec fait sortir le script avec un code d'erreur.

L'analyse et le rapprochement sont testés hors ligne sur des fixtures `moc_`.

## Algorithme « À faire maintenant »

Pour le profil sélectionné et ses séries suivies :

1. Candidats : pour chaque quête non terminée d'une série suivie, la première étape non cochée, dans l'ordre des étapes.
2. Une étape est prête si :
   - toutes les quêtes de `prerequisiteQuestIds` sont terminées ;
   - `characterLevel` atteint `levelMin` ;
   - `startCriterion` est vide ou n'utilise que des conditions que l'application sait évaluer.
3. Une étape bloquée affiche son motif : prérequis manquant (avec le nom de la quête), niveau insuffisant, critère non évalué (affiché brut).
4. Tri des étapes prêtes, dans cet ordre :
   - nombre de séries suivies qui contiennent la quête, décroissant ;
   - priorité manuelle de la série ;
   - même sous-zone que la dernière étape cochée ;
   - écart entre `optimalLevel` et `characterLevel` ;
   - ordre dans le parcours de la série.
5. Liste courte : les 5 premières en vue complète, les 3 premières en mode mini.
6. Filtres rapides : série, sous-zone, prêtes seulement ou bloquées aussi.

## Écrans

- Vue complète :
  - à gauche, les séries suivies avec leur anneau de progression ;
  - au centre, le parcours de la série sélectionnée ;
  - à droite, « À faire maintenant » ;
  - en haut, le profil, l'état du collecteur et le bouton qui coupe les animations.
- Parcours : les chapitres dans l'ordre, les quêtes avec leur état ; une pastille signale les quêtes partagées avec d'autres séries suivies.
- Fiche de quête :
  - étapes et objectifs en clair, PNJ, coordonnées [x,y], miniature de carte ;
  - bouton pour copier les coordonnées ;
  - « Voir sur Duffus » : `/quete/<slug>` si la quête est rapprochée, sinon `/guide/<slug>` pour une série issue d'un guide, sinon le bouton est masqué ;
  - notes ;
  - le lien s'ouvre dans le navigateur du système.
- Catalogue : onglets guides Duffus, catégories DofusDB, succès (si confirmés), île de Nowel, séries personnelles ; recherche de quêtes pour composer une série personnelle.
- Mode mini (environ 320 × 260 px, toujours au premier plan) : les 3 premières étapes, la case à cocher, la copie des coordonnées, et un bouton pour revenir à la vue complète.
- Profils et réglages : création et choix du profil, personnage associé, niveau, animations, export et import JSON.
- Raccourcis globaux : `Ctrl+Alt+D` pour passer en mode mini et en revenir, `Ctrl+Alt+F` pour mettre la fenêtre au premier plan ou l'en retirer.

## Animations

- Fond : miniature de carte floutée en léger panoramique lent.
- Image du Dofus de la série (images d'objets dofusdude) sur un socle, avec un halo et des particules en canvas, en nombre plafonné. Elle n'apparaît que si `dofusItemId` est connu ; sinon, un visuel neutre sans contenu du domaine la remplace.
- Motion :
  - transitions de mise en page entre les écrans et vers le mode mini ;
  - ressorts sur le remplissage des anneaux.
- Étape cochée : elle s'envole hors de la liste avec une gerbe de particules, puis la liste se réorganise.
- Bouton qui coupe les animations, enregistré dans les réglages. `prefers-reduced-motion` est respecté par défaut.
- Aucun visuel repris des rendus de personnages de Duffus.

## Ordre de développement

1. T1 – Contrôle des sources, rapport dans `docs/sources-check.md`, puis arrêt :
   - revérifier les points d'accès et les volumes de DofusDB ;
   - chercher les points d'accès des noms d'objets et de sous-zones ;
   - lister les `typeId` d'objectifs qui portent un PNJ et les conditions de `startCriterion` que l'application sait évaluer ;
   - calculer le `slug.fr` normalisé des 1 984 quêtes et lister les homonymes ;
   - rapprocher les slugs lus dans les 30 guides Duffus (Chrome, lecture seule), en commençant par `/guide/dofus-des-glaces`, et lister les slugs non rapprochés ;
   - vérifier le lien succès → quêtes sur 20 succès tirés au hasard ;
   - rapprocher par nom les quêtes de la page Nowel ;
   - comparer `quest_id` et `name` d'une réponse réelle de `127.0.0.1:8000/api/quests` avec les `id` et `name` de DofusDB ;
   - identifier une source pour la version du jeu.
2. T2 – Squelette de l'application : Tauri 2, React, TypeScript, Vite ; commandes `typecheck`, `lint`, `test` et `build` déclarées dans `harness.json` ; production d'un exécutable portable vide.
3. T3 – Import DofusDB : script `tools/import`, fichiers bruts, catalogue consolidé, icônes, images d'objets dofusdude et miniatures de cartes téléchargées une fois. Vérification : tests hors ligne sur `moc_raw_dofusdb.json` et code de sortie des contrôles.
4. T4 – Import des guides Duffus :
   - procédure de lecture dans Chrome, guide `/guide/dofus-des-glaces` en priorité ;
   - analyse de `duffus-guides.json`, chapitres et slugs, rapprochement ;
   - rapport des non-rapprochés remis au client ;
   - analyse testée sur `moc_duffus_guide.json`.
5. T5 – Import de l'île de Nowel, seulement après la réponse du client au point ouvert 3 :
   - lecture de la page, chapitres et noms de quêtes, rapprochement ;
   - rapport des non-rapprochés remis au client ;
   - analyse testée sur `moc_nowel.html`.
6. T6 – Séries de succès : seulement si T1 confirme le lien, sinon ticket abandonné avec l'accord du client.
7. T7 – Stockage local et cochage manuel : schéma SQLite, migrations, profils, chargement du catalogue, cochage manuel des étapes et des quêtes. Tests du dépôt de données.
8. T8 – Collecteur : client de `127.0.0.1:8000`, fonctionnement sans API, correspondance serveur et personnage du profil, cochage automatique. Bloqué si T1 n'a pas confirmé l'identifiant `quest_id`. Tests sur `moc_collector_quests.json`.
9. T9 – Catalogue et séries : choix des séries suivies, séries personnelles par recherche.
10. T10 – Progression : anneaux, parcours chapitre par chapitre, quêtes partagées.
11. T11 – Fiche de quête : objectifs, PNJ, coordonnées, miniature, copie, « Voir sur Duffus ».
12. T12 – « À faire maintenant » : algorithme, filtres, motifs de blocage, tests sur fixtures `moc_`.
13. T13 – Suivi : notes, historique du jour, export et import JSON, avec un test aller-retour de l'export.
14. T14 – Fenêtre : toujours au premier plan, mode mini, raccourcis globaux. Tests des réglages et du basculement du mode mini, puis `build`.
15. T15 – Visuel et animations : fond, socle et halo, particules, ressorts, envol des étapes, bouton de coupure. Tests de la coupure des animations et de `prefers-reduced-motion`, puis `build`.
16. T16 – Livraison : `tauri build` produit l'exécutable portable. La recette sur le PC de l'amie suit une check-list écrite dans `docs/`, qui inclut un appel à `127.0.0.1:8000`.

17. T17 – Mise à jour automatique (décision 0008) : installeur NSIS, plugin updater, bandeau de mise à jour, script `npm run release`, procédure `docs/release.md`. Validé par le client le 2026-12-01 (« je valide »). Mise à jour de 0.2.0 vers 0.2.1 testée et validée par le client le 2026-12-02 (« nickel, c'est validé tout est ok »).

18. T18 – Quêtes répétables (décision 0009) : rythme affiché, épinglage quête par quête, série automatique « Quêtes répétables ». Validé par le client le 2026-12-02 (« on est bon, tu peux push »).

19. T19 – Remise à zéro des quêtes journalières et hebdomadaires (décision 0010). Validé par le client le 2026-12-02 (« on est bon, tu peux push »).

20. T20 – Prérequis « quête commencée » et symbole « déjà faite » (décision 0011). Validé par le client le 2026-12-02 (« on est bon, tu peux push »).

21. T21 – Mode mini : choix de la série et de la zone. TODO liste : toute quête ajoutable en un clic, série automatique (décision 0012). Validé par le client le 2026-12-02 (« on est bon, tu peux push »).

Chaque ticket se termine par un `/harness:checkpoint` et un arrêt pour validation.

## Données fictives restant en place

- `tests/fixtures/moc_catalog.json` : remplace le catalogue consolidé dans les tests (`moc_quest_1`, `moc_step_1`, `moc_npc_1`, `moc_series_1`…).
- `tests/fixtures/moc_raw_dofusdb.json` : remplace les réponses brutes DofusDB pour tester l'analyse de T3.
- `tests/fixtures/moc_duffus_guide.json` : remplace un relevé de guide Duffus pour tester T4.
- `tests/fixtures/moc_nowel.html` : remplace la page Nowel pour tester l'extraction de T5.
- `tests/fixtures/moc_collector_quests.json` : remplace une réponse de l'API locale (`moc_server`, `moc_character`).
- `src/catalog-loader/moc_ui_catalog.json` : catalogue de l'interface en développement, tant que les rapports de non-rapprochés de T4 et T5 ne sont pas validés par le client. Il est retiré de l'application livrée.

## Points ouverts

1. Personnage et profil (réponse 7) : le cochage automatique ne s'applique que si le couple serveur et personnage de l'API égale celui du profil sélectionné. À confirmer.
2. Niveau du personnage : l'API locale ne le fournit pas. Il est saisi à la main dans le profil. À confirmer.
3. Page Nowel : lue par une simple requête HTTP dans le script d'import, pas dans Chrome. L'accord de réutilisation donné concerne Duffus ; pour dofuspourlesnoobs.com, il est à définir avec le client. T5 attend cette réponse. Après accord, cette source et les images dofusdude seront ajoutées à la règle réseau de `CLAUDE.md`.
10. Dofus associé à chaque série : aucune source ne fournit cette correspondance. Elle est à définir avec le client, série par série, ou par une source qu'il désignera. En attendant, un visuel neutre est affiché.
11. `quest_id` de l'API locale : sa correspondance avec l'`id` DofusDB est à vérifier en T1. Si elle n'est pas confirmée, T8 reste bloqué et la question revient au client.
4. Page Nowel : elle décrit l'édition close le 06 janvier 2026. La mise à jour pour l'édition 2026 est à vérifier à l'import.
5. Version du jeu : source à identifier en T1. À défaut, saisie à la main au lancement de l'import.
6. Emplacement des données de l'exécutable portable : dossier de données de l'application dans `%LOCALAPPDATA%` ou dossier à côté de l'exécutable. Par défaut, `%LOCALAPPDATA%`. À confirmer.
7. WebView2 doit être présent sur le PC de l'amie, ce qui est le cas par défaut sous Windows 11. À vérifier en T16.
8. Taille des miniatures de cartes : une seule échelle, cartes référencées uniquement. Le volume sera mesuré en T3.
9. Le format de `startCriterion` n'est pas documenté. Les conditions évaluables seront listées en T1. Les autres restent affichées brutes comme « critère non évalué ».

## État au 2026-12-01 (mode autonome)

Tickets T1 à T16 développés en une seule passe, sans arrêt intermédiaire, à la demande du client. Hypothèses par défaut appliquées : `docs/decisions/0005-autonomous-defaults.md`.

- T1 : `docs/sources-check.md` (`npm run sources:check`).
- T2 à T6 : import (`docs/import.md`), catalogue dans `public/catalog/`.
- T7 à T15 : application dans `src/`, tests dans `tests/`.
- T16 : exécutable portable produit par `npm run app:build`. Check-list de recette : `docs/recette.md` (à dérouler sur le PC de l'amie).
