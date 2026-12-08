# Règles de regroupement

Type: grilling
Status: resolved
Blocked by: 03, 05, 06

## Question

Quelles règles la composition applique-t-elle ? À trancher, pour chaque critère, s'il est impératif ou une préférence et dans quel ordre il compte : niveau, tranche d'âge (du niveau, écart dans le groupe), durée payée, disponibilités communes (au moins la durée du cours), taille cible. Puis : quels élèves entrent dans le calcul (sans groupe seulement, d'un niveau, tous) ; élève sans niveau, sans durée, sans plage (disponible partout) ; groupe incomplet ; la composition fixe-t-elle aussi le créneau du groupe, ou seulement ses membres ; raisons données pour un élève non placé.

## Answer

Décidé le 05/12/2026. L'algorithme suit les [Algorithmes de composition](03-algorithmes-de-composition.md) : paquets, puis glouton par créneau le plus dense.

**Élèves concernés.** La composition ne prend que les élèves **sans groupe** dans la saison. Les élèves déjà en groupe ne bougent pas, et on peut relancer le calcul après de nouveaux ajouts. Chaque élève reçoit **un seul** groupe composé ; un deuxième cours s'ajoute à la main. Ce point est à revoir selon la réponse du club ([Questions au club](01-questions-au-club.md)).

**Critères impératifs.** Ils servent à former les paquets.
- **Niveau** : un seul par groupe.
- **Durée payée** : une seule par groupe. Le mélange de durées ne se fait qu'à la main, et reste signalé « durée différente ».
- **Catégorie** Enfant / Adulte : celle renseignée, sinon celle proposée d'après la date de naissance. Elle fixe aussi la taille visée, réglée dans la saison (4 enfants, 6 adultes ; [Effectifs 4 et 6](06-effectifs-4-et-6.md)).
- **Tranche d'âge du niveau**, quand elle est renseignée : l'âge au début de la saison doit y tomber ([Tranche d'âge des niveaux](05-tranche-dage-des-niveaux.md)). Aucun écart d'âge maximal tant que le club n'a pas répondu.
- **Créneau commun** : au moins la durée du cours, au pas de 15 min, dans les jours affichés et l'amplitude de la saison, dans les plages de chaque membre **et** dans celles d'au moins un moniteur actif. Les cours de ce moniteur, les courts et les cours existants n'entrent pas en compte : ils relèvent de « Proposer des créneaux ».

**Ordre de choix.**
1. Le créneau qui réunit le plus d'élèves, plafonné à la taille visée.
2. Les élèves les plus contraints d'abord, c'est-à-dire ceux qui ont le moins de créneaux possibles.
3. En cas d'égalité : les âges les plus proches, puis le créneau prioritaire du §7 bis (enfants : mercredi et samedi ; adultes : début à 18h ou plus tard), puis le plus tôt dans la semaine.
4. Les élèves **sans plage**, disponibles partout, passent **en dernier**, pour compléter les groupes. Ils portent la mention « disponibilités non renseignées » dans la proposition.
- Le calcul est déterministe : tri final sur nom, prénom et identifiant.

**Groupe incomplet.** Un groupe est proposé dès **2 élèves**, signalé « Incomplet : 2 / 4 ». Un élève seul reste non placé. Ce seuil est à revoir avec la réponse du club.

**Résultat.** Chaque groupe proposé comprend :
- ses membres ;
- son niveau, sa durée et sa catégorie ;
- son maximum, égal à la taille visée ;
- le **créneau commun** qui l'a formé, à titre indicatif.

Aucun cours n'est créé : le placement réel (moniteur, court) passe ensuite par « Proposer des créneaux ».

**Raisons d'un élève non placé.** On donne la première qui s'applique, dans cet ordre :
1. « Niveau non renseigné », « Durée payée non renseignée » ou « Catégorie non renseignée » (ni catégorie ni date de naissance). Aussi « Date de naissance non renseignée » quand le niveau a une tranche.
2. « Âge hors de la tranche du niveau ».
3. « Aucun créneau possible » : aucune plage de la durée, ou aucun moniteur disponible dans ses plages.
4. « Aucun autre élève compatible » : même niveau, durée, catégorie et tranche.
5. « Aucun créneau commun avec des élèves compatibles ».
6. « Seul élève restant » : groupes possibles complets, et il reste un élève.

Le libellé exact des raisons est laissé au [Parcours de la proposition](09-parcours-de-la-proposition.md).
