# Procédure d'import

À relancer à chaque nouvelle version du jeu. C'est le seul moment où le réseau est utilisé.

## 1. DofusDB

```
npm run import:dofusdb
```

- Lit la version du jeu sur `https://api.dofusdb.fr/version`.
- Pagine les points d'accès listés dans `docs/sources.md`.
- Écrit les fichiers bruts dans `data/raw/<version>/`. Ce dossier est ignoré par git.

## 2. Guides Duffus, lus dans Chrome par l'agent

Un script ne peut pas piloter Chrome. Cette étape est faite par Claude in Chrome, en lecture seule : aucune case cochée, aucun compte.

1. Ouvrir `https://duffus.fr/guides` et relever les 30 liens `/guide/<slug>`.
2. Pour chaque guide :
   - ouvrir la page ;
   - pour chaque bouton de chapitre (`button.gc-chapter-item` dans `.gce-chapitres-groupe`), cliquer le bouton pour afficher le chapitre ;
   - relever dans `.gc-quests-list .qb-card` le lien du titre (`.qb-title a`).
3. Écrire le relevé dans `data/sources/<version>/duffus-guides.txt`, au format suivant :

```
#READ <date> https://duffus.fr/guides
#G <slug du guide>|<titre>|<nom du Dofus affiché>
#C <groupe>|<titre du chapitre>
q:<slug /quete/>|<libellé>
n:<libellé d'une entrée sans page /quete/>
```

Ne jamais cliquer les cases à cocher ni le bouton « Tout décocher » des guides.

## 3. Île de Nowel

```
npm run import:nowel
```

Ce script lit `https://www.dofuspourlesnoobs.com/icircle-de-nowel.html`, puis écrit `nowel.html` et `nowel.json` dans `data/sources/<version>/`.

## 4. Catalogue, images et contrôle

```
npm run import:build
npm run import:assets
npm run sources:check
```

- `import:build` :
  - écrit `public/catalog/catalog.json` et `data/sources/<version>/match-report.json` ;
  - sort en erreur si un contrôle échoue.
- `import:assets` :
  - télécharge une seule fois les miniatures de cartes, en WebP de 320 px de large ;
  - télécharge les icônes des Dofus des séries ;
  - range le tout dans `public/catalog/`.
- `sources:check` :
  - régénère `docs/sources-check.md` ;
  - ce fichier contient les volumes, les rapprochements, l'échantillon de succès, la comparaison avec l'API locale et les entrées non rapprochées à revoir avec le client.

## 5. Exécutable

```
npm run app:build
```

L'exécutable portable est produit dans `src-tauri/target/release/dofus-todo-companion.exe`.
