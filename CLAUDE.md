# dofus-todo-companion

Application de bureau Windows qui suit la progression de plusieurs séries de quêtes Dofus 3 en parallèle et propose les petites étapes à faire en priorité.

<!-- harness:begin harness -->
## Harnais

Ce dépôt utilise le plugin `harness` : configuration dans `.claude/harness.json`, commandes `/harness:*`, hooks de garde (attribution, format des commits, fichiers `.env` et secrets, écritures en production). Ne pas contourner un hook : corriger la cause du blocage.
<!-- harness:end harness -->

<!-- harness:begin isolation if=workflow.clientMode -->
## Cloisonnement

- Ne s'appuyer sur aucune mémoire persistante, conversation antérieure ou fichier extérieur à ce dépôt.
- Sources de vérité, dans cet ordre : les réponses écrites du client dans la session, puis ce fichier CLAUDE.md.
- Ne réutiliser aucun code, aucune donnée ni aucune convention provenant d'un autre projet présent sur la machine.
<!-- harness:end isolation -->

<!-- harness:begin anti-invention if=domain.antiInvention -->
## Règle anti-invention (absolue)

Interdiction d'inventer quoi que ce soit lié au domaine Dofus 3 : noms ou composition des séries de quêtes, quêtes, étapes et objectifs, PNJ, coordonnées [x,y] et cartes, niveaux, critères et prérequis.

- Information Dofus 3 manquante : poser la question au client et attendre sa réponse avant de continuer sur ce point.
- Données nécessaires au développement ou aux tests : créer des données fictives, chaque élément fictif étant préfixé par `moc_` à tous les niveaux (fichiers, identifiants, valeurs affichées).
- Une donnée fictive ne doit jamais imiter un contenu réel du domaine.

Exemple accepté : `{ "id": "moc_item_1", "name": "moc_Item1" }`.
Exemple refusé : une liste de valeurs du domaine inventée et présentée comme réelle. Attendu à la place : demander au client, ou utiliser des valeurs `moc_`.
<!-- harness:end anti-invention -->

<!-- harness:begin language -->
## Langue

- Échanges, comptes rendus et tickets : fr.
- Code (variables, fonctions, composants, fichiers, dossiers, messages de commit) : en.
- Commentaires : aucun commentaire dans le code.
<!-- harness:end language -->

<!-- harness:begin method -->
## Méthode de travail

- Phase 1 : configuration de Claude Code (`/harness:init`).
- Phase 2 : questions au client (8 maximum, en un seul message, chacune avec une hypothèse par défaut validable d'un mot), puis plan sans code (`/harness:kickoff`).
- Phase 3 : un ticket à la fois. Après chaque ticket : vérifications, corrections, commit, puis arrêt pour validation (`/harness:checkpoint`).
- Ne jamais passer à la phase suivante sans validation écrite du client.
- Vérifications : `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` ; exécutable : `npm run app:build` ; publication d'une version : `npm run release -- <x.y.z>`.
- Aucune dépendance payante, aucun service externe nécessitant une clé d'API sans accord du client.
<!-- harness:end method -->

<!-- harness:begin questions -->
## Comportement en cas de question

- Ne jamais demander d'autorisation d'accès, de permission d'exécuter une commande ou de confirmation technique : agir.
- Questions autorisées uniquement : informations du domaine, choix fonctionnels (stack, placement, persistance, sources de données), validations aux points d'arrêt.
- Points d'arrêt : fin de phase 1, envoi des questions de phase 2, plan de phase 2 rédigé, chaque ticket terminé, toute information du domaine manquante rencontrée en cours de route.
- Blocage technique : 2 approches maximum, puis arrêt et exposé du problème en 5 lignes maximum.
- Messages sans préambule, sans flatterie, sans conclusion motivationnelle, sans résumé des instructions.
<!-- harness:end questions -->

<!-- harness:begin report -->
## Format de compte rendu à chaque point d'arrêt

```
## Fait
- 5 lignes maximum, une action par ligne.

## Fichiers créés ou modifiés
- chemin : rôle en une ligne.

## Données moc_ en place
- nom : ce qu'elle remplace. "Aucune" si vide.

## Questions
- numérotées, avec hypothèse par défaut. "Aucune" si vide.

## Incertitudes
- ce qui n'a pas pu être vérifié, ou "Aucune".

## Prochaine étape
- une ligne.
```
<!-- harness:end report -->

## Règles propres au projet

### Choix validés par le client

1. Dépôt séparé dans `C:\Users\cleme\devspace\CLAUDE\`.
2. Stack : Tauri 2, React, TypeScript, Vite ; Motion pour les animations ; SQLite local via le plugin Tauri ; fenêtre toujours au premier plan, raccourcis globaux, mode mini d'environ 320 × 260 px.
3. Quêtes terminées lues sur l'API locale de `dofus-price-captor` : `GET http://127.0.0.1:8000/api/quests` (serveur, personnage actif, `observed_at`, `quests[]` avec `quest_id`, `name`, `level`, `category_id`). API muette : l'application continue sans cochage automatique.
4. Étape en cours d'une quête cochée à la main. Aucun nouveau décodage réseau dans ce projet.
5. L'auteur de duffus.fr a donné son accord pour la réutilisation de son contenu.
6. Navigateur (Claude in Chrome) autorisé sur duffus.fr en lecture seule : aucune case cochée, aucune saisie, aucun compte.

### Sources et réseau

- Sources du domaine autorisées et constats initiaux : `docs/sources.md`. Toute valeur du domaine en provient ou d'une lecture réelle, sinon « à définir avec le client ».
- Appels réseau uniquement dans le script d'import lancé à la main (DofusDB et ses images, page Nowel de dofuspourlesnoobs.com et son image, lecture de duffus.fr dans Chrome et vignettes de ses guides). En fonctionnement, l'application n'appelle que `127.0.0.1:8000`, plus la vérification de mise à jour sur les Releases GitHub de `platypuuus/dofus-todo-companion` au lancement (décision 0008) ; les liens Duffus et dofuspourlesnoobs s'ouvrent dans le navigateur du système.
- Procédure d'import : `docs/import.md`.
- Icônes et cartes téléchargées une fois et versionnées avec la version du jeu.
- Aucune action dans le jeu, aucune modification du client de jeu, aucune lecture de la mémoire du processus.
- Aucune dépendance qui envoie de la télémétrie.
- Aucune attribution Claude dans les commits, la documentation ou le code.
