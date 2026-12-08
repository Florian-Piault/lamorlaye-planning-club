# Algorithmes de composition

Type: research
Status: resolved

## Question

Quelles approches permettent de répartir des élèves en groupes de taille cible (4 ou 6) qui partagent un niveau, une durée de cours (1h / 1h30), une tranche d'âge et un créneau commun de disponibilité, en hors ligne, dans le navigateur (TypeScript, sans solveur externe), sous la seconde à la volumétrie cible (`docs/SPECS.md` §11.5) ? Réponse complète : deux ou trois approches (glouton par créneau, regroupement par chevauchement de plages, programmation par contraintes légère…) avec leurs limites (qualité, explicabilité de « pourquoi cet élève n'est pas placé », déterminisme) ; ce que le moteur de « Proposer des créneaux » (L28, `src/domain/`) peut fournir tel quel ; une recommandation.

## Answer

**Recommandation : paquets puis glouton par créneau le plus dense** (approche A), avec au besoin une seule passe d'amélioration déterministe (déplacer un élève isolé vers un groupe non plein).

**Volumétrie** (`docs/SPECS.md` §11.5 : 500 élèves, 60 groupes, 150 cours). Environ 350 débuts au pas de 15 min par durée, 2 durées, soit environ 700 créneaux. La matrice élèves × créneaux (environ 350 000 tests) se calcule en quelques millisecondes. La performance ne départage donc pas les approches : la qualité et l'explicabilité, si. Banc existant : `src/domain/volumetry.perf.test.ts` (`buildVolumeData`, `src/test/volumetry.ts`), qui ne mesure pas encore `proposeSlots`.

**Approches**
- **A. Paquets + glouton.** On découpe les élèves en paquets compatibles : niveau × durée × catégorie, plus une bande d'âge s'il y en a. Dans chaque paquet, on calcule par créneau l'ensemble des élèves disponibles (bitset). On choisit ensuite le créneau qui en réunit le plus, plafonné à la cible 4 ou 6. Départage : écart d'âge, puis `isPreferredSlot`. Les élèves les plus contraints passent d'abord, et les placés sont retirés. Cette heuristique de k-set packing (Hurkens & Schrijver 1989) donne une bonne qualité et une explicabilité excellente. Elle est déterministe par tri sur des clés stables, pour un effort d'environ 200 lignes.
- **B. Cliques de chevauchement des plages.** Avec plusieurs plages sur plusieurs jours, le graphe n'est plus un graphe d'intervalles (Golumbic 1980). Il faut alors revérifier le créneau commun. B est redondant avec A et moins explicable.
- **C. A + recherche locale** (déplacements et échanges). C'est la démarche du *student sectioning* d'UniTime : Müller & Murray, *Annals of OR* 181, 2010 ; voir aussi Schaerf, *AI Review* 13, 1999. Elle donne la meilleure qualité, mais une explicabilité plus faible et un effort moyen à élevé. Son déterminisme exige une graine fixe et un nombre d'itérations borné.
- Un PLNE (programme linéaire en nombres entiers) serait optimal, mais il demande un solveur : exclu.

**Réutilisable** (moteur L28)
- `src/domain/proposals.ts` : `proposeSlots` (`:184`), avec la boucle jour × début (`:210-247`) et les filtres moniteur, court et plafond de courts (`:222-236`). On l'appelle en aval pour donner un créneau, un moniteur et un court à chaque groupe composé.
- Dans le même fichier : `ProposalStudent` (`:40`), où manquent le niveau et la date de naissance ; `PROPOSAL_STEP` (`:32`) ; `proposalDuration` et `groupCategory` (`:134`, `:141`) ; `isPreferredSlot` (`:148`) ; `NoProposalReason` (`:93`), qui sert de modèle aux raisons.
- `src/domain/availability.ts` : `isStudentAvailableDuring` (`:188`).
- `src/domain/groups.ts` : `ageOn` (`:6`) et `isInAgeRange` (`:37`).
- `src/domain/students.ts` : `proposeCategory` (`:37`).
- Garder deux moteurs purs, composition puis créneaux, testables séparément.

**Raisons d'un élève non placé**, dans un ordre fixe et quel que soit l'algorithme, calculées sur la matrice :
1. donnée manquante (niveau, durée, date de naissance) ;
2. aucun créneau de la durée dans ses plages ;
3. aucun autre élève compatible ;
4. aucun créneau commun avec des élèves compatibles ;
5. groupes possibles complets, ou reste inférieur à la taille minimale.

Piège : les élèves **sans plage** sont disponibles partout. Il faut les placer en dernier, sinon ils saturent les meilleurs créneaux.

**Questions ouvertes pour les tickets suivants**
- Où vit la tranche d'âge : sur le niveau ou dans un écart maximal au sein du groupe ([Tranche d'âge des niveaux](05-tranche-dage-des-niveaux.md)) ?
- Quelle est la taille minimale d'un groupe incomplet ([Règles de regroupement](08-regles-de-regroupement.md)) ?
- Ajouter un cas composition au banc de performance.
