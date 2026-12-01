# 0005 - Hypothèses par défaut appliquées en autonomie

- Date : 2026-12-01
- Statut : validée par le client (mode autonome), à confirmer à la relecture
- Ticket : aucun

## Contexte

Le plan laissait des points ouverts. Après la phase 2, le client a écrit : « tu es desormais en autonomie, dev tout est je review a la fin ». Les hypothèses par défaut proposées dans le plan ont donc été appliquées sans nouvel arrêt.

## Décision

- Point ouvert 1 : le cochage automatique ne s'applique que si le serveur et le personnage de l'API égalent ceux du profil. Si le profil n'a pas de personnage associé, rien n'est coché et un bouton propose d'associer le personnage actif.
- Point ouvert 2 : le niveau est saisi à la main dans le profil. Tant qu'il est vide, les conditions de niveau sont signalées « non vérifiées » au lieu de bloquer.
- Point ouvert 3 :
  - la page Nowel est lue par une requête HTTP ;
  - sa réutilisation est supposée acceptée, à confirmer par le client.
- Point ouvert 5 : la version du jeu vient de `https://api.dofusdb.fr/version`.
- Point ouvert 6 :
  - la base SQLite est placée par le plugin SQL de Tauri, dans le dossier de configuration de l'application (`%APPDATA%\fr.devspace.dofus-todo-companion`) ;
  - ce n'est pas `%LOCALAPPDATA%`, car le plugin ne permet pas de choisir ce dossier sans ajouter un plugin de fichiers.
- Point ouvert 10 :
  - l'image du Dofus d'une série vient du nom du Dofus affiché sur la page du guide Duffus, rapproché d'un objet DofusDB de type 23 ;
  - sans correspondance, un visuel neutre s'affiche.
- Les images d'objets viennent de DofusDB plutôt que de dofusdude.

## Conséquences

Chaque point peut être changé à la relecture sans reprise de structure : réglages, fonctions `matchProfile`, `computeTodo` et `dofusItemFor`.
