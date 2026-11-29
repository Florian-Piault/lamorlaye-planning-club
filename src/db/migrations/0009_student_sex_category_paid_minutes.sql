-- Sexe, catégorie et durée payée de l'élève (docs/SPECS.md §3.5, v1.3) : trois colonnes
-- facultatives, avec leurs contrôles de valeurs.
--
-- drizzle-kit propose de reconstruire `students` pour y poser les contrôles : ce serait vider
-- `group_students` et `student_availabilities` par la cascade (voir 0005). SQLite accepte une
-- contrainte CHECK de colonne dans `ALTER TABLE … ADD COLUMN` : aucune table n'est recréée,
-- les déclencheurs de lecture seule (0004, 0005) restent en place. Le snapshot Drizzle décrit
-- les mêmes contrôles au niveau de la table ; seule leur place dans le texte du schéma diffère.
-- Une valeur vide (NULL) passe les trois contrôles : les fiches existantes restent valides.

ALTER TABLE `students` ADD COLUMN `sex` text CONSTRAINT "students_sex_check" CHECK(sex in ('F', 'M'));
--> statement-breakpoint
ALTER TABLE `students` ADD COLUMN `category` text CONSTRAINT "students_category_check" CHECK(category in ('child', 'adult'));
--> statement-breakpoint
ALTER TABLE `students` ADD COLUMN `paid_minutes` integer CONSTRAINT "students_paid_minutes_check" CHECK(paid_minutes in (60, 90));
