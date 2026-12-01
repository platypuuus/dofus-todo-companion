# 0004 - Livraison portable, sans outil de suivi

- Date : 2026-12-01
- Statut : livraison portable remplacée par 0008 ; absence d'outil de suivi toujours valable
- Ticket : aucun

## Contexte

Installation sur le PC de l'amie et suivi du projet.

## Décision

Exécutable portable (réponse 5 : « executable portable »). Aucun outil de suivi (réponse 4 : « aucun ») : le backlog est la liste ordonnée de `docs/plan.md`. Raccourcis `Ctrl+Alt+D` et `Ctrl+Alt+F` (réponse 8 : « oui »).

## Conséquences

Pas d'installeur MSI ; WebView2 requis sur la machine cible. `tracker.type` reste `none`.
