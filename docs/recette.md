# Recette sur le PC de l'amie

À faire avec l'installeur `dofus-todo-companion_<version>_x64-setup.exe` des Releases GitHub, avec `dofus-price-captor` lancé.

## Préalables

- [ ] Windows 10 ou 11 avec WebView2 (présent par défaut sous Windows 11).
- [ ] `http://127.0.0.1:8000/api/connected-character` répond dans un navigateur.

## Démarrage

- [ ] L'installeur s'exécute sans droits administrateur et l'application démarre.
- [ ] Quand une version plus récente est publiée, le bandeau « Nouvelle version disponible » apparaît au lancement. « Installer » met à jour l'application et la relance, et la progression est conservée.
- [ ] Le catalogue se charge : version du jeu visible dans Réglages › Catalogue.
- [ ] Un profil « Mon personnage » est créé au premier lancement.

## Collecteur

- [ ] Le badge du haut affiche « Associer <personnage> à ce profil ? ». Le bouton de Réglages associe le personnage.
- [ ] Après l'association, le badge passe au vert et les quêtes déjà terminées sont cochées (« cochée par le collecteur » dans la fiche).
- [ ] En changeant de personnage en jeu, le badge signale un autre personnage et rien n'est coché sur le profil courant.
- [ ] Quand `dofus-price-captor` est arrêté, le badge passe à « hors ligne » et l'application reste utilisable.

## Séries et progression

- [ ] Suivre les séries : Dofus Pourpre, Dofus Émeraude, Dofus des Glaces (DDG), île de Nowel.
- [ ] Chaque série a un anneau de progression, un parcours chapitre par chapitre et une pastille sur les quêtes partagées.
- [ ] Les entrées « non rapprochées » des guides s'affichent en gris, avec leur lien quand il existe.

## À faire maintenant

- [ ] Saisir le niveau dans Réglages. Les étapes prêtes s'affichent et les bloquées montrent leur motif.
- [ ] Cocher une étape : elle s'envole, l'étape suivante apparaît et l'historique du jour la note.
- [ ] Le bouton de coordonnées copie `/travel x,y`.
- [ ] Les filtres série, zone et bloquées fonctionnent.

## Fiche de quête

- [ ] Départ : PNJ, coordonnées et miniature de carte.
- [ ] Étapes cochables et objectifs en clair.
- [ ] « Voir sur Duffus » ouvre la bonne page dans le navigateur.
- [ ] Les notes sont conservées après un redémarrage.

## Fenêtre

- [ ] `Ctrl+Alt+D` bascule entre le mode mini (environ 320 × 260 px, toujours au premier plan) et la vue complète, même quand le jeu a le focus.
- [ ] `Ctrl+Alt+F` épingle ou détache la vue complète.
- [ ] La position du mode mini est retenue.
- [ ] Le bouton étincelle coupe toutes les animations.

## Sauvegarde

- [ ] Réglages › Exporter crée un JSON dans les téléchargements.
- [ ] Réglages › Importer restaure ce fichier.
