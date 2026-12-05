# Traçabilité composition des groupes → lots → tests

> Référence : [spec de la composition des groupes](../.plan/composition-groupes/spec.md) (user stories 1 à 55), [`.plan/composition-groupes/lots.md`](../.plan/composition-groupes/lots.md) (lots L29 à L36). Les versions précédentes restent dans [`TRACABILITE.md`](TRACABILITE.md) (v1.0), [`TRACABILITE-V1.1.md`](TRACABILITE-V1.1.md) (v1.1), [`TRACABILITE-V1.2.md`](TRACABILITE-V1.2.md) (disponibilités des élèves) et [`TRACABILITE-V1.3.md`](TRACABILITE-V1.3.md) (retours du club).
>
> Chaque user story et chaque critère est rattaché au lot qui l'implémente et aux tests qui le vérifient. Les sections s'ajoutent lot par lot.

**Légende** (comme pour la v1.3)

- `E:` Playwright (`e2e/*.spec.ts`), sous Chromium et WebKit — `pnpm test:e2e`. Nom du test entre guillemets, `›` sépare le `describe` du test.
- `V:` Vitest (`src/**/*.test.ts`) — `pnpm test`.
- `M:` recette manuelle (`docs/RECETTE.md`, numéro de ligne).

## Critères d'acceptation

| Critère | Lot | Tests |
|---|---|---|
| Migration : élèves, composition des groupes, disponibilités et déclencheurs conservés ; plus de colonne `sex` | L31 | V: `src/db/migrations.test.ts` « migration 0011 : retrait du sexe de l'élève › retire la colonne sans toucher aux élèves, à leurs groupes, à leurs plages ni aux déclencheurs » (base 1.2.0 en 0009 peuplée : sexe, catégorie, plages et groupes renseignés, saison archivée ; 0010 puis 0011 appliquées), « … › garde les contrôles de catégorie et de durée payée, les cascades et la lecture seule » |
| Import : une colonne « Sexe » ou « Genre » s'importe comme colonne non reconnue, sans avertissement de ligne | L31 | V: `src/domain/studentImport.test.ts` « correspondance des colonnes › n'associe plus à aucun champ une colonne Sexe ou Genre (L31) », « planImport › importe un fichier à colonne Sexe sans en tenir compte ni avertir (L31) » ; E: `eleve-categorie-duree.spec.ts` « fiche élève : catégorie et durée payée › importe les colonnes Catégorie et Durée, ignore la colonne Sexe, puis filtre « Adulte » + « 1h30 » » |
| RGPD et reprise des coordonnées : aucun sexe | L31 | V: `src/domain/rgpd.test.ts` « export des données › présente la personne et ses fiches par saison, de la plus ancienne à la plus récente » (aucune propriété « sexe ») ; `src/db/repositories/rgpd.test.ts` « RGPD : export des données › exporte toutes les fiches d'un élève en JSON lisible » (le JSON ne contient pas « sexe ») ; `src/domain/duplicates.test.ts` « doublons d'élève › ne reprend ni le sexe, ni la catégorie, ni la durée payée » |
| Fiche élève sans liste « Sexe » ; page du groupe sans ligne de répartition | L31 | E: `eleve-categorie-duree.spec.ts` « fiche élève : catégorie et durée payée › propose « Enfant » pour un élève de 9 ans ; « Adulte » choisi est enregistré » (ni liste ni libellé « Sexe », en création comme à la réouverture) ; `composition-duree.spec.ts` « composition d'un groupe selon la durée payée › sur un groupe au cours d'1h, le candidat payé 1h30 porte le badge ; une fois ajouté, il est signalé dans « Élèves du groupe » », « … › sur un groupe sans cours, aucun candidat ne porte le badge ; aucune ligne de répartition sous « Élèves du groupe » » |

## User stories

### Taille des groupes (L34)

| # | Story (résumé) | Tests |
|---|---|---|
| 15 | Régler dans la fiche de la saison la taille des groupes d'enfants (4) et d'adultes (6) | E: `saisons.spec.ts` « saisons › règle la taille des groupes, la garde à la réouverture et la recopie à la duplication » (4 et 6 lus dans la fiche de la saison créée avec les valeurs par défaut ; aides annoncées ; 0 et vide refusés avec « Entre 1 et 99 élèves. » à la place de l'aide, et 4 et 6 toujours là après être passé par l'onglet Courts ; 5 et 8 enregistrés, relus de la même façon ; affichés « enfants 5, adultes 8 » sur la saison terminée) ; V: `src/domain/validation.test.ts` « validation des fiches › lit la taille des groupes : obligatoire, de 1 à 99 » (1 et 99 acceptés ; 0, 100, vide, négatif, décimal et texte refusés) ; `src/db/repositories/seasons.test.ts` « saisons › modifie une saison » (5 et 8 enregistrés) ; base : `src/db/migrations.test.ts` « migration 0010 : taille des groupes › n'accepte qu'un entier de 1 à 99 et garde la lecture seule des saisons archivées » |
| 16 | Réglage recopié à la duplication de la saison | E: `saisons.spec.ts` « saisons › règle la taille des groupes, la garde à la réouverture et la recopie à la duplication » (fenêtre « Nouvelle saison » pré-remplie avec 5 et 8, gardés par la saison dupliquée) ; V: `src/domain/seasonDuplication.test.ts` « saison suivante proposée › reprend les réglages d'affichage, les courts réservés aux cours et la taille des groupes » ; `src/db/repositories/seasonDuplication.test.ts` « nouvelle saison par duplication › archive la saison d'origine et active la nouvelle » (5 et 8 enregistrés sur la nouvelle saison) |
| 17 | Les saisons existantes reçoivent 4 et 6 à la mise à jour | V: `src/db/migrations.test.ts` « migration 0010 : taille des groupes › donne 4 (enfants) et 6 (adultes) aux saisons existantes, sans toucher au reste » (saison en cours et saison terminée ; saisons, groupes, composition et déclencheurs inchangés) |
| 18 | Un groupe créé à la main garde un maximum vide par défaut | E: `niveaux-effectif.spec.ts` « niveaux du club et effectif facultatif › un groupe créé sans maximum compte 10 élèves sans être signalé trop plein » (« Élèves au maximum » vide dans la fiche d'un nouveau groupe, la saison ayant ses tailles 4 et 6) |

### Retrait du champ Sexe (L31)

| # | Story | Tests |
|---|---|---|
| 51 | Plus de champ Sexe dans la fiche élève | E: `eleve-categorie-duree.spec.ts` « fiche élève : catégorie et durée payée › propose « Enfant » pour un élève de 9 ans ; « Adulte » choisi est enregistré » ; « … › importe les colonnes Catégorie et Durée, ignore la colonne Sexe, puis filtre « Adulte » + « 1h30 » » (fiche importée sans liste « Sexe ») |
| 52 | Plus de ligne « 2 filles, 1 garçon · 3 enfants » sous « Élèves du groupe » | E: `composition-duree.spec.ts` « composition d'un groupe selon la durée payée › sur un groupe au cours d'1h, le candidat payé 1h30 porte le badge ; une fois ajouté, il est signalé dans « Élèves du groupe » » (membres enfants et adulte, aucune ligne avant ni après l'ajout), « … › sur un groupe sans cours, aucun candidat ne porte le badge ; aucune ligne de répartition sous « Élèves du groupe » » (champ d'ajout immobile) |
| 53 | Colonne « Sexe » ou « Genre » ignorée à l'import | V: `src/domain/studentImport.test.ts` « correspondance des colonnes › n'associe plus à aucun champ une colonne Sexe ou Genre (L31) », « planImport › importe un fichier à colonne Sexe sans en tenir compte ni avertir (L31) » ; E: `eleve-categorie-duree.spec.ts` « fiche élève : catégorie et durée payée › importe les colonnes Catégorie et Durée, ignore la colonne Sexe, puis filtre « Adulte » + « 1h30 » » (aucune liste « Sexe » dans la correspondance, colonne n° 3 associée à rien, aucun avertissement dans l'aperçu) |
| 54 | Export RGPD et reprise des coordonnées sans sexe | V: `src/domain/rgpd.test.ts` « export des données › présente la personne et ses fiches par saison, de la plus ancienne à la plus récente » ; `src/db/repositories/rgpd.test.ts` « RGPD : export des données › exporte toutes les fiches d'un élève en JSON lisible » ; `src/domain/duplicates.test.ts` « doublons d'élève › ne reprend ni le sexe, ni la catégorie, ni la durée payée » |
| 55 | Mise à jour sans perte, après la sauvegarde « Avant mise à jour » | V: `src/db/migrations.test.ts` « migration 0011 : retrait du sexe de l'élève › retire la colonne sans toucher aux élèves, à leurs groupes, à leurs plages ni aux déclencheurs » ; sauvegarde préalable : `src/db/migrations.test.ts` « sauvegarde avant mise à jour › sauvegarde une base existante avant de la migrer, et elle seule » (migrations en attente jusqu'à `0011_student_drop_sex` comprise), « … › ne migre rien si la sauvegarde échoue, avec un message clair » ; « migration 0005 : téléphone de l'élève facultatif › migre une sauvegarde v1.0 rouverte depuis son fichier » |

## Données et migration

- Migration `0010_season_group_sizes` (L34) : V: `src/db/migrations.test.ts` « migration 0010 : taille des groupes › donne 4 (enfants) et 6 (adultes) aux saisons existantes, sans toucher au reste », « … › n'accepte qu'un entier de 1 à 99 et garde la lecture seule des saisons archivées » (contrôles `seasons_child_group_size_check` et `seasons_adult_group_size_check`, valeur vide refusée) ; les suites « migration 0005 : … », « migration 0006 : … », « migration 0007 : … », « migration 0009 : … » et « sauvegarde avant mise à jour » attendent désormais aussi 0010.
- Migration `0011_student_drop_sex` (L31) écrite à la main (`ALTER TABLE students DROP COLUMN sex`) : drizzle-kit proposait une reconstruction de `students`, qui aurait vidé `group_students` et `student_availabilities` par la cascade. Le snapshot `meta/0011_snapshot.json` et le journal sont ceux de drizzle-kit ; `pnpm db:generate` ne propose plus rien.

## Couvertures partielles

- **Story 15** : l'usage des tailles par la composition (taille visée, maximum des groupes créés) relève de L35 et L36 ; L34 ne pose que le réglage.
- **Story 55** : restauration d'une sauvegarde 1.2.0 dans l'application, à rattacher à `docs/RECETTE.md` en L30.
- SQLite de l'application (3.46, `tauri-plugin-sql`) : `DROP COLUMN` vérifié en Vitest sur sql.js (3.49) seulement ; la restauration d'une sauvegarde 1.2.0 dans l'application relève de la vérification à la main de L30.
