# Inventaire du champ Sexe

Type: research
Status: resolved

## Question

Où le champ Sexe de l'élève (v1.3, `F` / `M`) est-il utilisé, et comment le retirer de la base ? Réponse complète : chaque usage dans le code, les tests (unitaires et e2e), l'import, les exports (Excel, CSV, RGPD), la répartition du groupe, la duplication de saison, la spec (`docs/SPECS.md`) ; la contrainte en base (`0009_student_sex_category_paid_minutes.sql`) et la façon sûre de retirer la colonne (`ALTER TABLE … DROP COLUMN` possible avec la version de SQLite embarquée, ou recréation de `students` sur le modèle de `0005_student_phone_optional.sql`, avec ses tables dépendantes et déclencheurs).

## Answer

**Retrait par `ALTER TABLE students DROP COLUMN sex`, sans recréer la table.** Environ 100 endroits dans 31 fichiers, dont environ 37 dans 9 fichiers de production.

**Migration**
- Dans 0009 (l. 11), la colonne porte sa propre contrainte : ``ADD COLUMN `sex` text CONSTRAINT "students_sex_check" CHECK(sex in ('F', 'M'))``.
- Versions de SQLite : 3.46.0 dans l'application (`tauri-plugin-sql` 2 → `sqlx` 0.8.6 → `libsqlite3-sys` 0.30.1 bundled) et 3.49.1 dans les tests (sql.js 1.14.2). Les deux dépassent 3.35, version requise par `DROP COLUMN`.
- Aucun obstacle :
  - ni clé primaire, ni UNIQUE, ni index, ni clé étrangère sur la colonne ;
  - aucun déclencheur ni aucune vue ne la cite ;
  - la seule contrainte CHECK est la sienne.
- `DROP COLUMN` réécrit la table sans `DROP TABLE` : aucune cascade sur `group_students` ni sur `student_availabilities`, et les déclencheurs sont conservés. Vérifié en mémoire (sql.js, en transaction, avec un déclencheur) : il reste en place et la contrainte disparaît.
- Compatible avec l'application des migrations en transaction (`src/db/migrate.ts:78-86`).
- À prévoir :
  - drizzle-kit risque de proposer une reconstruction, comme pour 0009 ; écrire alors `0010_*.sql` à la main et aligner `meta/0010_snapshot.json` et `_journal.json` ;
  - les valeurs saisies sont perdues, mais conservées par la sauvegarde « Avant mise à jour ».
- **Repli** (reconstruction sur le modèle de 0005), plus lourd aujourd'hui qu'en 0005 :
  - reconstruire en plus `student_availabilities` (clé vers `students`, index, 3 déclencheurs) ;
  - recréer les déclencheurs dont le corps lit `students` (`levels_archived_delete`, `student_availabilities_archived_*`) ;
  - reprendre les CHECK de `category` et de `paid_minutes`.

**Production**
- Schéma : `src/db/schema.ts:62-64, 268-269, 278`.
- Validation : `src/domain/validation.ts:9, 163`.
- `src/domain/students.ts:12-21` (`SEX_LABELS`).
- Import, `src/domain/studentImport.ts` (11 endroits) :
  - champ « Sexe » et ses synonymes, `:118-121` ;
  - `SEX_VALUES` et `parseSex`, `:401-421` ;
  - mise à jour des doublons, `:566` ;
  - avertissement « Sexe inconnu », `:674-676`.
- RGPD : `src/domain/rgpd.ts:15, 116`.
- Reprise des coordonnées d'une saison passée : `src/domain/duplicates.ts:157-184`.
- Répartition du groupe : `src/features/referentiels/groupes/composition.ts:185-226`.
- Ligne de répartition : `GroupPage.tsx:407, 477-480`.
- Fiche élève : `StudentForm.tsx:17, 35, 58, 74, 419-433`.

**Non concernés**
- `exports.ts` ;
- `StudentsTab.tsx` (pas de colonne Sexe) ;
- la duplication de saison (copie implicite par `...s`) ;
- `src-tauri`.

**Tests**
- 14 fichiers unitaires et utilitaires, environ 45 endroits. Le bloc 0009 de `src/db/migrations.test.ts:671-763` casse ; il faut aussi `fixtures.ts` et `src/test/e2e.ts`.
- e2e, environ 20 endroits :
  - `e2e/eleve-sexe-categorie-duree.spec.ts`, dont la position des colonnes à `:130` ;
  - `e2e/fixtures/eleves-sexe-categorie-duree.csv` ;
  - `e2e/composition-duree-repartition.spec.ts`.

**Documentation**
- `docs/SPECS.md` : 8 lignes (`:42, 96-97, 302, 303, 319, 325, 337, 393`) ;
- une entrée sous « Non publié » de `docs/CHANGELOG.md` ;
- éventuellement `docs/TRACABILITE-V1.3.md` (16 lignes).
