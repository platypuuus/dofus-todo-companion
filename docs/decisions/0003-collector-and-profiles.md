# 0003 - Cochage automatique et profils

- Date : 2026-12-01
- Statut : validée par le client
- Ticket : aucun

## Contexte

L'API locale de `dofus-price-captor` renvoie les quêtes terminées du personnage actif.

## Décision

Quêtes terminées lues sur `GET http://127.0.0.1:8000/api/quests`, étape en cours cochée à la main. Pas de bascule automatique de profil selon le personnage actif (réponse 7 : « non »).

## Conséquences

Le profil se choisit à la main ; le cochage automatique n'est appliqué que si le personnage de l'API correspond au profil (à confirmer, point ouvert 1 du plan).
