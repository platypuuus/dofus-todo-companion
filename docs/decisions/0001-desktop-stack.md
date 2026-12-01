# 0001 - Stack de l'application de bureau

- Date : 2026-12-01
- Statut : validée par le client
- Ticket : aucun

## Contexte

Application Windows avec mini-fenêtre au premier plan, raccourcis globaux, animations riches et stockage local.

## Décision

Tauri 2, React, TypeScript, Vite ; Motion pour les animations ; SQLite local via le plugin Tauri ; fenêtre toujours au premier plan, raccourcis globaux, mode mini d'environ 320 × 260 px. Choix validé avant la phase 2 (voir `CLAUDE.md`).

## Conséquences

Une partie Rust minimale dans `src-tauri/`, l'interface dans `src/`.
