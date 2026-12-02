# 0010 - Remise à zéro des quêtes répétables

- Date : 2026-12-02
- Statut : demandée par le client
- Ticket : T19 (`docs/plan.md`)

## Décision

Demande du client : « fait en sorte que les quetes repetable 1 se décoche tout les jours a minuit, et les type 2 tout les mardi a 8h ».

## Conséquences

- Heures en heure de Paris (hypothèse). Toutes les quêtes de type 1 et 2 sont concernées, épinglées ou non.
- Une quête terminée et ses étapes sont décochées. Une quête seulement commencée n'est pas touchée.
- Une quête décochée reste comptée comme déjà faite pour les prérequis (statut `todo` enregistré).
- Le collecteur ne coche plus ces quêtes : sa liste ne dit pas quand elles ont été faites. Il les note seulement comme déjà faites.
- Types 3 et -1 : inchangés.
