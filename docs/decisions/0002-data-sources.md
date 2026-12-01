# 0002 - Sources des données du domaine

- Date : 2026-12-01
- Statut : validée par le client
- Ticket : aucun

## Contexte

Les séries, quêtes, étapes, PNJ et coordonnées ne doivent jamais être inventés.

## Décision

DofusDB (API publique), les 30 guides Duffus lus dans Chrome en lecture seule à chaque import (réponse 3 : « défaut »), la page dofuspourlesnoobs.com pour l'île de Nowel (réponse 2 : « https://www.dofuspourlesnoobs.com/icircle-de-nowel.html »), images d'objets dofusdude. « DDG » = guide `/guide/dofus-des-glaces` (réponse 1 : « oui »). Succès vérifiés sur 20 succès tirés au hasard (réponse 6 : « defaut »).

## Conséquences

Tout passe par le script d'import lancé à la main ; l'application n'appelle que `127.0.0.1:8000` en fonctionnement.
