# Traçabilité composition des groupes → lots → tests

> Référence : [spec de la composition des groupes](../.plan/composition-groupes/spec.md) (user stories 1 à 55), [`.plan/composition-groupes/lots.md`](../.plan/composition-groupes/lots.md) (lots L29 à L36). Les versions précédentes restent dans [`TRACABILITE.md`](TRACABILITE.md) (v1.0), [`TRACABILITE-V1.1.md`](TRACABILITE-V1.1.md) (v1.1), [`TRACABILITE-V1.2.md`](TRACABILITE-V1.2.md) (disponibilités des élèves) et [`TRACABILITE-V1.3.md`](TRACABILITE-V1.3.md) (retours du club).
>
> Chaque user story est rattachée au lot qui l'implémente et aux tests qui la vérifient. Les sections s'ajoutent lot par lot.

**Légende** (comme pour la v1.3)

- `E:` Playwright (`e2e/*.spec.ts`), sous Chromium et WebKit — `pnpm test:e2e`. Nom du test entre guillemets, `›` sépare le `describe` du test.
- `V:` Vitest (`src/**/*.test.ts`) — `pnpm test`.
- `M:` recette manuelle (`docs/RECETTE.md`, numéro de ligne).

## User stories

### Taille des groupes (L34)

| # | Story (résumé) | Tests |
|---|---|---|
| 15 | Régler dans la fiche de la saison la taille des groupes d'enfants (4) et d'adultes (6) | E: `saisons.spec.ts` « saisons › règle la taille des groupes, la garde à la réouverture et la recopie à la duplication » (4 et 6 lus dans la fiche de la saison créée avec les valeurs par défaut ; aides annoncées ; 0 et vide refusés avec « Entre 1 et 99 élèves. » à la place de l'aide, et 4 et 6 toujours là après être passé par l'onglet Courts ; 5 et 8 enregistrés, relus de la même façon ; affichés « enfants 5, adultes 8 » sur la saison terminée) ; V: `src/domain/validation.test.ts` « validation des fiches › lit la taille des groupes : obligatoire, de 1 à 99 » (1 et 99 acceptés ; 0, 100, vide, négatif, décimal et texte refusés) ; `src/db/repositories/seasons.test.ts` « saisons › modifie une saison » (5 et 8 enregistrés) ; base : `src/db/migrations.test.ts` « migration 0010 : taille des groupes › n'accepte qu'un entier de 1 à 99 et garde la lecture seule des saisons archivées » |
| 16 | Réglage recopié à la duplication de la saison | E: `saisons.spec.ts` « saisons › règle la taille des groupes, la garde à la réouverture et la recopie à la duplication » (fenêtre « Nouvelle saison » pré-remplie avec 5 et 8, gardés par la saison dupliquée) ; V: `src/domain/seasonDuplication.test.ts` « saison suivante proposée › reprend les réglages d'affichage, les courts réservés aux cours et la taille des groupes » ; `src/db/repositories/seasonDuplication.test.ts` « nouvelle saison par duplication › archive la saison d'origine et active la nouvelle » (5 et 8 enregistrés sur la nouvelle saison) |
| 17 | Les saisons existantes reçoivent 4 et 6 à la mise à jour | V: `src/db/migrations.test.ts` « migration 0010 : taille des groupes › donne 4 (enfants) et 6 (adultes) aux saisons existantes, sans toucher au reste » (saison en cours et saison terminée ; saisons, groupes, composition et déclencheurs inchangés) |
| 18 | Un groupe créé à la main garde un maximum vide par défaut | E: `niveaux-effectif.spec.ts` « niveaux du club et effectif facultatif › un groupe créé sans maximum compte 10 élèves sans être signalé trop plein » (« Élèves au maximum » vide dans la fiche d'un nouveau groupe, la saison ayant ses tailles 4 et 6) |

## Données et migration

- Migration `0010_season_group_sizes` (L34) : V: `src/db/migrations.test.ts` « migration 0010 : taille des groupes › donne 4 (enfants) et 6 (adultes) aux saisons existantes, sans toucher au reste », « … › n'accepte qu'un entier de 1 à 99 et garde la lecture seule des saisons archivées » (contrôles `seasons_child_group_size_check` et `seasons_adult_group_size_check`, valeur vide refusée) ; les suites « migration 0005 : … », « migration 0006 : … », « migration 0007 : … », « migration 0009 : … » et « sauvegarde avant mise à jour » attendent désormais aussi 0010.

## Couvertures partielles

- **Story 15** : l'usage des tailles par la composition (taille visée, maximum des groupes créés) relève de L35 et L36 ; L34 ne pose que le réglage.
