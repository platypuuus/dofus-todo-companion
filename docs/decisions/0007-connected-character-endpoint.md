# 0007 - Personnage connecté lu sur l'API locale

- Date : 2026-12-01
- Statut : validée par le client
- Ticket : aucun

## Contexte

`GET /api/quests` de `dofus-price-captor` renvoie toujours le personnage enregistré du serveur actif : un autre personnage connecté n'est pas visible. Demande du client : « détecter le nouveau personnage qui se connecte, sans que ça change dans le price captor ».

## Décision

Lecture de `GET http://127.0.0.1:8000/api/connected-character` : dernier personnage sélectionné dans le jeu, enregistré ou non, avec son niveau et ses quêtes terminées, même forme que `/api/quests`. Le comportement de `dofus-price-captor` reste inchangé. Associer le personnage actif à un profil reprend aussi son niveau quand il est connu.

## Conséquences

Remplace la source de la décision 0003. Le profil se choisit toujours à la main.
