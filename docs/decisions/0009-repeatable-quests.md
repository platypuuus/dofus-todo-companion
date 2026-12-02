# 0009 - Quêtes répétables et épinglage

- Date : 2026-12-02
- Statut : demandée par le client
- Ticket : T18 (`docs/plan.md`)

## Contexte

Le catalogue indiquait seulement si une quête est répétable, sans son rythme.

## Décision

Demande du client : « non seulement les quetes doivent etre marqué, mais ils faut qu'elles puissent etre epinglé indépendament, ce qui les ajoutes automatiquement à une nouvelle série "quete répétable" ou seul apparaissent les quetes que l'utilisateur a épinglé ».

## Conséquences

- `repeatType` est traduit en rythme à l'import (`docs/sources.md`).
- La série est propre à chaque profil. Elle apparaît à la première quête épinglée et disparaît avec la dernière.
- Pas de remise à zéro automatique des quêtes cochées dans T18 : voir la décision 0010.
- Complément du client, 2026-12-02 : onglet « Quêtes épinglées » du catalogue, avec les quêtes épinglées puis la recherche parmi toutes les quêtes répétables.
