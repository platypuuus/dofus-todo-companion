# 0011 - Prérequis « quête commencée » et symbole « déjà faite »

- Date : 2026-12-02
- Statut : validée par le client
- Ticket : T20 (`docs/plan.md`)

## Contexte

Le critère `Qa=<quête>` (quête en cours) n'était pas évalué, et les quêtes concernées exigeaient une quête terminée.

## Décision

Réponse du client aux propositions : « oui pour tout. ajoute aussi un symbole si la quete répétable a déja été faite une fois ».

## Conséquences

- `Qa=<quête>` est rempli si la quête est commencée ou a déjà été terminée. `Qa!` et `Qc` restent non évalués.
- Bouton « Commencer la quête » dans la fiche et la vue mini, avec annulation.
- Table `quest_done_once` : quêtes déjà terminées au moins une fois, par profil. Rouvrir la première réalisation d'une quête efface la marque ; les suivantes la conservent.
- Remplace le statut `todo` de la décision 0010 pour mémoriser une quête déjà faite.
