-- Retrait du sexe de l'élève (docs/SPECS.md §3.5, lot L31) : le club ne s'en sert pas.
--
-- Écrite à la main. drizzle-kit propose de reconstruire `students` : ce serait vider
-- `group_students` et `student_availabilities` par la cascade et emporter les déclencheurs
-- (voir 0005). `ALTER TABLE … DROP COLUMN` (SQLite 3.35 et plus : 3.46 dans l'application,
-- 3.49 dans les tests) réécrit la table sans `DROP TABLE` : composition des groupes,
-- disponibilités et déclencheurs de lecture seule restent en place. La colonne ne porte que
-- sa propre contrainte CHECK (0009), qui part avec elle ; aucun index, clé ni déclencheur ne
-- la cite. Les valeurs saisies restent dans la sauvegarde « Avant mise à jour ».

ALTER TABLE `students` DROP COLUMN `sex`;
