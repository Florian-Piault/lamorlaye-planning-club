# Traçabilité retours du club → lots → tests

> Référence : [spec des retours du club](../.plan/retours-club/spec.md) (36 user stories), [`.plan/retours-club/lots.md`](../.plan/retours-club/lots.md) (lots L23 à L30), critères du club CA-x dans [`retours.md`](../.plan/retours-club/retours.md). Les versions précédentes restent dans [`TRACABILITE.md`](TRACABILITE.md) (v1.0), [`TRACABILITE-V1.1.md`](TRACABILITE-V1.1.md) (v1.1) et [`TRACABILITE-V1.2.md`](TRACABILITE-V1.2.md) (disponibilités des élèves).
>
> Chaque user story est rattachée au lot qui l'implémente et aux tests qui le vérifient. Les sections s'ajoutent lot par lot.

**Légende** (comme pour la v1.2)

- `E:` Playwright (`e2e/*.spec.ts`), sous Chromium et WebKit — `pnpm test:e2e`. Nom du test entre guillemets, `›` sépare le `describe` du test.
- `V:` Vitest (`src/**/*.test.ts`) — `pnpm test`.
- `P:` mesure de temps (`*.perf.test.ts`), seuils `perfLimit` — `pnpm test:perf`, hors `pnpm check`.
- `M:` recette manuelle (`docs/RECETTE.md`, numéro de ligne).

## User stories

### Limite de courts (L27, CA-3.3)

| # | Story (résumé) | Tests |
|---|---|---|
| 23 | Régler pour la saison les « Courts réservés aux cours » | E: `limite-courts.spec.ts` « courts réservés aux cours › un 3e cours en même temps est signalé sur les trois cours, et enregistré » (réglage saisi dans la fiche de la saison, « Modifications enregistrées. », valeur relue) ; V: `src/domain/validation.test.ts` « validation des fiches › lit les courts réservés aux cours : vide ou de 1 à 99 » ; recopie à la duplication : `src/domain/seasonDuplication.test.ts` « saison suivante proposée › reprend les réglages d'affichage et les courts réservés aux cours » (2 → « 2 », vide → vide), `src/db/repositories/seasonDuplication.test.ts` « nouvelle saison par duplication › archive la saison d'origine et active la nouvelle » (réglage enregistré sur la nouvelle saison) |
| 24 | Avertir quand plus de courts que ce nombre sont occupés en même temps, sans bloquer | E: `limite-courts.spec.ts` « courts réservés aux cours › un 3e cours en même temps est signalé sur les trois cours, et enregistré » (limite à 2, deux cours le mercredi à 14h sans avertissement ; le 3e cours, sur « Court 3 », montre « 3 courts occupés en même temps (2 réservés aux cours) » dans « Nouveau cours » avant l'enregistrement, qui aboutit : 3 cours en base, « Avertissements (3) » avec le message sur chacun, cours marqué sur la grille) ; V: `src/domain/conflicts.test.ts` « 8. courts réservés aux cours › ne dit rien tant que la limite est respectée », « … › avertit chacun des cours au-delà de la limite » (un avertissement sur chacun des 3, pas sur le 4e cours plus tard ; même message pendant un glisser ; accord « 1 réservé »), « … › avertit aussi le cours commencé avant le pic » (cours de 13h30 averti par les deux cours de 14h00), « … › compte des courts distincts au même instant, pas des cours qui se suivent » (cours qui se suivent ; deux cours sur un même court), « … › ne compte pas une séance annulée » ; « relecture L2 : cas limites des conflits › le calcul de la semaine équivaut au contrôle cours par cours » (avec et sans limite) ; P: `src/domain/conflicts.perf.test.ts` « performance › garde ce temps avec la limite de courts (contrôle 8) » |
| 25 | Pas de contrôle tant que rien n'est réglé | E: `limite-courts.spec.ts` « courts réservés aux cours › sans réglage, trois cours en même temps ne sont pas signalés » (champ vide à la création de la saison, trois cours le mercredi à 14h, « Avertissements (0) ») ; V: `conflicts.test.ts` « 8. courts réservés aux cours › ne contrôle rien quand le réglage est vide » (vide, absent, index sans réglage) |

## Données et migration

- Migration `0007_season_lesson_courts_max` (L27) : V: `src/db/migrations.test.ts` « migration 0007 : courts réservés aux cours › ajoute le réglage vide sans toucher aux saisons ni à leur lecture seule » (saisons inchangées, réglage vide, lecture seule de la saison archivée, contrôle `seasons_lesson_courts_max_check`) ; les suites « migration 0005 : … », « migration 0006 : … » et « sauvegarde avant mise à jour » attendent désormais aussi 0007.

## Couvertures partielles

- **CA-3.3 « dérogation possible »** : rendue par l'avertissement non bloquant (spec, « Limite de courts »), sans geste propre de dérogation.
- **Story 23** : la reprise du réglage dans la fenêtre « Nouvelle saison » (duplication) n'est prouvée qu'en Vitest (`nextSeasonValues`), pas par un parcours à l'écran.
