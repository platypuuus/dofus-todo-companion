# Contrôle des sources

Généré par `npm run sources:check` le 2026-12-01. Version du jeu : 3.7.14.18 (point d'accès DofusDB `/version`).

## DofusDB

Lecture du 2026-12-01.

| Point d'accès | Éléments |
|---|---|
| `/quests` | 1984 |
| `/quest-categories` | 44 |
| `/quest-steps` | 2233 |
| `/quest-objectives` | 15595 |
| `/quest-objective-types` | 18 |
| `/npcs` | 6487 |
| `/monsters` | 5135 |
| `/items` | 21622 |
| `/map-positions` | 15470 |
| `/subareas` | 569 |
| `/areas` | 70 |
| `/achievements` | 2777 |
| `/achievement-objectives` | 8936 |
| `/achievement-categories` | 134 |

- Noms d'objets : `/items`. Noms de sous-zones : `/subareas`, de zones : `/areas`. Noms de monstres : `/monsters`.
- Position d'un objectif : `coords` quand il est fourni, sinon `posX`/`posY` de sa carte (`mapId`).

### Types d'objectifs qui citent un PNJ (marqueur `{npc,ID}` dans le texte)

| typeId | Objectifs |
|---|---|
| 1 | 4214 |
| 2 | 323 |
| 3 | 2146 |
| 9 | 799 |
| 12 | 363 |

### Conditions de `startCriterion`

Évaluées par l'application : `PL` (niveau du personnage) et `Qf` (quête terminée). Les autres sont affichées comme « condition non vérifiée ».

| Clé | Quêtes |
|---|---|
| PL | 1524 |
| Qf | 1423 |
| Qa | 813 |
| Ad | 390 |
| Pr | 348 |
| Ps | 281 |
| Pa | 264 |
| Sc | 202 |
| PO | 120 |
| Qo | 116 |
| Pm | 92 |
| PG | 76 |
| Qc | 70 |
| PZ | 55 |
| PJ | 53 |
| BT | 45 |
| OA | 28 |
| Pj | 25 |
| WE | 18 |
| QF | 16 |
| DD | 12 |
| SC | 10 |
| ST | 9 |
| DH | 4 |
| SH | 4 |
| DM | 3 |
| Sv | 3 |
| HA | 1 |
| Pz | 1 |
| Nf | 1 |

## Slugs

- Slugs Duffus calculés depuis `slug.fr` : 1984 quêtes, 4 slugs partagés par plusieurs quêtes :
  - `joyeux-nowel` : 34 quêtes (495, 496, 497, 498, 499, 500, 501, 502…)
  - `laisse-pas-trainer-tes-fils` : 2 quêtes (526, 527)
  - `devotion-a-sadida` : 2 quêtes (772, 775)
  - `preparatifs-de-nowel` : 3 quêtes (881, 887, 888)
- Quêtes lues dans les 30 guides Duffus (liens `/quete/<slug>`) : 627 rapprochées sur 633, 6 absentes, 0 ambiguës.
- Quêtes citées par leur nom (liens externes des guides Duffus et page Nowel) : 496 rapprochées sur 520, 22 absentes, 2 ambiguës.
- Guide `/guide/dofus-des-glaces` (DDG) : lu et rapproché comme les autres.

## Succès → quêtes

Lien trouvé dans `/achievement-objectives` : critère `Qf=<id de quête>`. 259 succès sur 2777 citent au moins une quête. Échantillon de 20 succès tirés au hasard (graine 20261201) :

| Succès | Nom | Quêtes liées | Quêtes |
|---|---|---|---|
| 2372 | Ben le Ripate | 0 | — |
| 2308 | Scarabosse Doré | 0 | — |
| 4882 | Asservis | 0 | — |
| 3078 | Le gardien de l'immaculé | 3 | Maudite disparition, Jusqu'à leur dernier soupir, Requiem pour un Yokai |
| 691 | Craqueleur Légendaire (Premier) | 0 | — |
| 5077 | Eliocalypse : Résilience | 18 | Le réveil de Pandala, À la croisée des mondes, Sous le bois de sa colère, Au nom de l'Art, La jetée des enfants perdus, Le festival de la lanterne, L'équilibre des forces, Sang d'encre, Maudite disparition, Jusqu'à leur dernier soupir, Requiem pour un Yokai, Main dans la main, Deux souffles, une inspiration, En ce jardin qui nous unit, Quand l'éveil n'est qu'un songe, Le dernier rempart, Par ce serment s'écrit le monde, Une bien étrange prophétie |
| 1005 | Wa Wobot (Blitzkrieg) | 0 | — |
| 8834 | La Déchireuse (Nomade) | 0 | — |
| 251 | Cimetière | 0 | — |
| 186 | Craqueleurs | 0 | — |
| 1188 | Je rêvais d'un autre monde | 1 | La quête de l'oiseau du temps |
| 4894 | Grand Jeu | 0 | — |
| 2324 | Gelées Royales | 0 | — |
| 173 | Minos | 0 | — |
| 4884 | Alchillusions | 0 | — |
| 2443 | Omega 10 | 0 | — |
| 9021 | Épreuve DOFOUSSE II | 0 | — |
| 6016 | Moon (Compagnon) | 0 | — |
| 475 | Friandises de Nowel | 0 | — |
| 768 | "Je m'appelle casse partout" | 0 | — |

## API locale dofus-price-captor

- Réponse lue : 267 quêtes terminées.
- `quest_id` présent dans DofusDB avec le même nom : 267 / 267.
- Aucun écart : `quest_id` correspond à l'`id` DofusDB.

## Entrées non rapprochées (à revoir avec le client)

| Série | Chapitre | Libellé lu | Motif |
|---|---|---|---|
| duffus:dofus-des-glaces | Frigost II | Lancez 'Mission Solution' et avancez jusqu'au drop des Blérices | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost II | Lancez 'Un ami qui ne vous veut pas que du bien' et faites une première fois le donjon. | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost III | Lancez 'Les derniers rescapés' | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost III | Lancez 'La vie de château' | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost III | Lancez 'Guerre froide'. | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost III | Lancez 'Chaud et Froid' et avancez jusqu'à l'étape du donjon Nileza. | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost III | Avancez 'Chaud et Froid' jusqu'aux donjons. | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost III | Avancez 'Les derniers rescapés' jusqu'à la quête suivante. | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost III | Lancez 'Le givre des révélations' et avancez jusqu'au donjon du Comte. | nom absent de DofusDB |
| duffus:dofus-des-glaces | Frigost III | Avancez 'Les derniers rescapés' jusqu'à la quête suivante. | nom absent de DofusDB |
| duffus:dofus-argente | Quêtes d'Astrub | Quête de classe | nom absent de DofusDB |
| duffus:dofus-cawotte | Astrub | Quête de classe | nom absent de DofusDB |
| duffus:dofus-emeraude | Astrub | Quête de classe | nom absent de DofusDB |
| duffus:dofus-pourpre | Astrub | Quête de classe | nom absent de DofusDB |
| duffus:dorigami | Astrub | Quête de classe | nom absent de DofusDB |
| duffus:dofus-turquoise | Astrub | Quête de classe | nom absent de DofusDB |
| duffus:dofus-tachete | Astrub | Quête de classe | nom absent de DofusDB |
| duffus:dofus-ivoire | Astrub | Quête de classe | nom absent de DofusDB |
| duffus:dofus-ebene | Astrub | Quête de classe | nom absent de DofusDB |
| duffus:saison-emeraude | Auspices d'Aerafal | Premier auspice d'Aerafal | slug absent de DofusDB |
| duffus:saison-emeraude | Auspices d'Aerafal | Deuxième auspice d'Aerafal | slug absent de DofusDB |
| duffus:saison-emeraude | Auspices d'Aerafal | Troisième auspice d'Aerafal | slug absent de DofusDB |
| duffus:saison-emeraude | Auspices d'Aerafal | Quatrième auspice d'Aerafal | slug absent de DofusDB |
| duffus:saison-emeraude | Auspices d'Aerafal | Cinquième auspice d'Aerafal | slug absent de DofusDB |
| duffus:saison-emeraude | Auspices d'Aerafal | Sixième auspice d'Aerafal | slug absent de DofusDB |
| nowel:ile-de-nowel | Les quêtes d'accès aux grottes des Grincheux | Copains comme cochon | nom absent de DofusDB |
| nowel:ile-de-nowel | La série de quête de Groocse | Des chants de Nowel | nom absent de DofusDB |
| nowel:ile-de-nowel | Les quêtes d'obtention des étoiles de Nowel | Donjon de Nowel | nom absent de DofusDB |
| nowel:ile-de-nowel | Les quêtes d'obtention des étoiles de Nowel | Préparatifs de Nowel | homonymes DofusDB |
| nowel:ile-de-nowel | Quêtes diverses | Joyeux Nowel | homonymes DofusDB |
