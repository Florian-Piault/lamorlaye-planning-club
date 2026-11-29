# Traçabilité retours du club → lots → tests

> Référence : [spec des retours du club](../.plan/retours-club/spec.md) (36 user stories), [`.plan/retours-club/lots.md`](../.plan/retours-club/lots.md) (lots L23 à L30), critères du club CA-x dans [`retours.md`](../.plan/retours-club/retours.md). Les versions précédentes restent dans [`TRACABILITE.md`](TRACABILITE.md) (v1.0), [`TRACABILITE-V1.1.md`](TRACABILITE-V1.1.md) (v1.1) et [`TRACABILITE-V1.2.md`](TRACABILITE-V1.2.md) (disponibilités des élèves).
>
> Chaque user story et chaque critère est rattaché au lot qui l'implémente et aux tests qui le vérifient. Les sections s'ajoutent lot par lot.

**Légende** (comme pour la v1.2)

- `E:` Playwright (`e2e/*.spec.ts`), sous Chromium et WebKit — `pnpm test:e2e`. Nom du test entre guillemets, `›` sépare le `describe` du test.
- `V:` Vitest (`src/**/*.test.ts`) — `pnpm test`.
- `P:` mesure de temps (`*.perf.test.ts`), seuils `perfLimit` — `pnpm test:perf`, hors `pnpm check`.
- `M:` recette manuelle (`docs/RECETTE.md`, numéro de ligne).

## Critères d'acceptation

| Critère | Lot | Tests |
|---|---|---|
| CA-1.2 Les 5 niveaux du club | L24 | V: `src/db/migrations.test.ts` « migration 0008 : niveaux du club et effectif maximum facultatif › ne garde que les 5 niveaux du club sur une base neuve », « … › met en tête les niveaux du club, désactive les anciens utilisés et supprime les autres » ; `src/db/repositories/seasons.test.ts` « niveaux › sont pré-remplis avec les 5 niveaux du club » ; E: `niveaux-effectif.spec.ts` « niveaux du club et effectif facultatif › sur une base neuve, le choix du niveau propose exactement les 5 niveaux du club » |
| CA-1.4 Capacité facultative, dépassement signalé (décision du 28/11/2026 : pas de défaut) | L24 | V: `src/domain/groups.test.ts` « alertes de composition › ne signale aucun effectif dépassé sans maximum, quel que soit l'effectif » ; E: `niveaux-effectif.spec.ts` « niveaux du club et effectif facultatif › un groupe créé sans maximum compte 10 élèves sans être signalé trop plein » |

## User stories

### Référentiels (L24)

| # | Story (résumé) | Tests |
|---|---|---|
| 11 | Niveaux par défaut du club | E: `niveaux-effectif.spec.ts` « niveaux du club et effectif facultatif › sur une base neuve, le choix du niveau propose exactement les 5 niveaux du club » (liste « Niveaux » et choix « Niveau » de la fiche groupe) ; V: `src/db/migrations.test.ts` « migration 0008 : niveaux du club et effectif maximum facultatif › ne garde que les 5 niveaux du club sur une base neuve », « … › n'ajoute pas en double un niveau du club déjà créé » ; `src/db/repositories/seasons.test.ts` « niveaux › sont pré-remplis avec les 5 niveaux du club » (identiques à `DEFAULT_LEVELS`) |
| 12 | Niveaux déjà utilisés conservés à la mise à jour | V: `src/db/migrations.test.ts` « migration 0008 : niveaux du club et effectif maximum facultatif › met en tête les niveaux du club, désactive les anciens utilisés et supprime les autres » (« Galaxie blanc » sur des groupes et élèves des deux saisons, « Galaxie vert » sur un seul élève, « Compétition » sur un seul groupe d'une saison archivée : archivés, élèves et groupes gardent leur niveau ; niveaux inutilisés supprimés ; niveau renommé et niveau ajouté par le club inchangés) ; reconstruction de `groups` sans perte : « … › conserve groupes, composition, cours et exceptions » (mêmes lignes, horodatages compris, mêmes déclencheurs et index, clés étrangères vers les tables définitives), « … › garde la lecture seule des saisons archivées » ; M: 11.1 (mise à jour d'une vraie base 1.2) |
| 13 | Effectif maximum facultatif | E: `niveaux-effectif.spec.ts` « niveaux du club et effectif facultatif › un groupe créé sans maximum compte 10 élèves sans être signalé trop plein » (champ vide par défaut, « 10 élèves » dans la fiche et la liste, sans icône « Groupe trop plein » ni alerte), « … › la grille, la fiche au survol et le panneau du cours affichent « N élèves » sans maximum » ; V: `src/domain/validation.test.ts` « validation des fiches › accepte un groupe sans effectif maximum » ; `src/domain/groups.test.ts` « effectif affiché › montre le ratio avec un maximum, le nombre d'élèves sans maximum » ; `src/features/pdf/model.test.ts` « feuilles d'appel › garde 2 lignes vierges et n'annonce pas de places pour un groupe sans maximum » (et « 3 élèves » sur le PDF de la semaine) ; `src/db/migrations.test.ts` « migration 0008 : niveaux du club et effectif maximum facultatif › rend l'effectif maximum facultatif, avec les mêmes contrôles » |
| 14 | Dépassement signalé quand un maximum est renseigné | V: `src/domain/groups.test.ts` « alertes de composition › ne signale aucun effectif dépassé sans maximum, quel que soit l'effectif » (même groupe limité à 9 : « 10 / 9 élèves »), « … › signale un effectif dépassé et les élèves hors tranche d'âge » ; E: `niveaux-effectif.spec.ts` « niveaux du club et effectif facultatif › un groupe créé sans maximum compte 10 élèves sans être signalé trop plein » (« Réserve », 10 élèves pour 9 : icône « Groupe trop plein ») ; `referentiels.spec.ts` « compose un groupe par recherche d'élèves et signale les dépassements » |

### Limite de courts (L27, CA-3.3)

| # | Story (résumé) | Tests |
|---|---|---|
| 23 | Régler pour la saison les « Courts réservés aux cours » | E: `limite-courts.spec.ts` « courts réservés aux cours › un 3e cours en même temps est signalé sur les trois cours, et enregistré » (réglage saisi dans la fiche de la saison, « Modifications enregistrées. », valeur relue) ; V: `src/domain/validation.test.ts` « validation des fiches › lit les courts réservés aux cours : vide ou de 1 à 99 » ; recopie à la duplication : `src/domain/seasonDuplication.test.ts` « saison suivante proposée › reprend les réglages d'affichage et les courts réservés aux cours » (2 → « 2 », vide → vide), `src/db/repositories/seasonDuplication.test.ts` « nouvelle saison par duplication › archive la saison d'origine et active la nouvelle » (réglage enregistré sur la nouvelle saison) |
| 24 | Avertir quand plus de courts que ce nombre sont occupés en même temps, sans bloquer | E: `limite-courts.spec.ts` « courts réservés aux cours › un 3e cours en même temps est signalé sur les trois cours, et enregistré » (limite à 2, deux cours le mercredi à 14h sans avertissement ; le 3e cours, sur « Court 3 », montre « 3 courts occupés en même temps (2 réservés aux cours) » dans « Nouveau cours » avant l'enregistrement, qui aboutit : 3 cours en base, « Avertissements (3) » avec le message sur chacun, cours marqué sur la grille) ; V: `src/domain/conflicts.test.ts` « 8. courts réservés aux cours › ne dit rien tant que la limite est respectée », « … › avertit chacun des cours au-delà de la limite » (un avertissement sur chacun des 3, pas sur le 4e cours plus tard ; même message pendant un glisser ; accord « 1 réservé »), « … › avertit aussi le cours commencé avant le pic » (cours de 13h30 averti par les deux cours de 14h00), « … › compte des courts distincts au même instant, pas des cours qui se suivent » (cours qui se suivent ; deux cours sur un même court), « … › ne compte pas une séance annulée » ; « relecture L2 : cas limites des conflits › le calcul de la semaine équivaut au contrôle cours par cours » (avec et sans limite) ; P: `src/domain/conflicts.perf.test.ts` « performance › garde ce temps avec la limite de courts (contrôle 8) » |
| 25 | Pas de contrôle tant que rien n'est réglé | E: `limite-courts.spec.ts` « courts réservés aux cours › sans réglage, trois cours en même temps ne sont pas signalés » (champ vide à la création de la saison, trois cours le mercredi à 14h, « Avertissements (0) ») ; V: `conflicts.test.ts` « 8. courts réservés aux cours › ne contrôle rien quand le réglage est vide » (vide, absent, index sans réglage) |

## Données et migration

- Migration `0007_season_lesson_courts_max` (L27) : V: `src/db/migrations.test.ts` « migration 0007 : courts réservés aux cours › ajoute le réglage vide sans toucher aux saisons ni à leur lecture seule » (saisons inchangées, réglage vide, lecture seule de la saison archivée, contrôle `seasons_lesson_courts_max_check`) ; les suites « migration 0005 : … », « migration 0006 : … » et « sauvegarde avant mise à jour » attendent désormais aussi 0007.
- Migration `0008_club_levels_optional_max_size` (L24) : voir les stories 12 et 13 ; « migration 0007 : … » attend aussi 0008, et la base v1.2 de « migration 0008 : … » comprend 0007.

## Couvertures partielles

- **CA-3.3 « dérogation possible »** : rendue par l'avertissement non bloquant (spec, « Limite de courts »), sans geste propre de dérogation.
- **Story 23** : la reprise du réglage dans la fenêtre « Nouvelle saison » (duplication) n'est prouvée qu'en Vitest (`nextSeasonValues`), pas par un parcours à l'écran.
- **Story 13** : l'effectif sans maximum dans le choix du groupe de la fiche élève n'est prouvé que par `describeGroupSize` (Vitest), pas à l'écran ; le rendu visuel du PDF n'est vérifié que sur son modèle.
