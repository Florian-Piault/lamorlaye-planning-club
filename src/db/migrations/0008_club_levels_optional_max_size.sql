-- Retours du club (docs/SPECS.md §3.4, §3.5 bis) : niveaux du club par défaut et effectif maximum
-- d'un groupe facultatif.
--
-- 1. Niveaux. Les 5 niveaux du club (liste identique à DEFAULT_LEVELS, src/domain/levels.ts, UUID
--    fixes) sont ajoutés en tête, sauf si un niveau de même libellé existe déjà. Les anciens niveaux
--    par défaut de 0002 (reconnus à leur UUID et à leur libellé d'origine : un niveau renommé est
--    devenu celui du club) sont supprimés s'ils ne sont utilisés par aucun élève ni aucun groupe,
--    de quelque saison que ce soit, et désactivés sinon : ils restent lisibles, plus proposés.
--
-- 2. Effectif maximum. SQLite ne sait pas retirer un NOT NULL : la table `groups` est reconstruite,
--    sans aucune perte, sur le modèle de 0005. Les migrations s'exécutent dans une transaction, clés
--    étrangères actives (`PRAGMA foreign_keys` y est sans effet). Supprimer `groups` viderait
--    `group_students` (cascade) et échouerait sur `lessons` et `lesson_exceptions` (restrict). Ces
--    trois tables sont donc reconstruites elles aussi, d'abord rattachées à la nouvelle table des
--    groupes (et `lesson_exceptions` à la nouvelle table des cours) ; les renommages finaux mettent
--    à jour ces références. Les déclencheurs de lecture seule des saisons archivées (0004, 0005)
--    disparaissent avec les tables et sont recréés à l'identique, comme celui des niveaux, qui
--    désigne `groups` (recréé après les renommages).

UPDATE `levels` SET `sort_order` = `sort_order` + 5;
--> statement-breakpoint
INSERT INTO `levels` (`id`, `label`, `sort_order`)
SELECT `id`, `label`, `sort_order` FROM (
	SELECT '12035849-36d7-43b0-b989-b414c8751232' AS `id`, 'Baby tennis' AS `label`, 0 AS `sort_order`
	UNION ALL SELECT '0f805dfd-ab65-4c10-a401-3b461bcfb7a4', 'Mini tennis', 1
	UNION ALL SELECT '1a69640d-f146-4e1b-b565-64419ad1d558', 'Initiation', 2
	UNION ALL SELECT 'ced8caa9-9398-40bc-8a9d-9853ab7165d6', 'Perfectionnement', 3
	UNION ALL SELECT 'e3d70fa6-39a5-4790-9398-b76b61b5c84f', 'Entraînement', 4
) AS `club`
WHERE NOT EXISTS (SELECT 1 FROM `levels` l WHERE lower(l.`label`) = lower(`club`.`label`));
--> statement-breakpoint
CREATE TEMP TABLE `__old_default_levels` AS
SELECT l.`id` FROM `levels` l
JOIN (
	SELECT '860b9a5b-2a50-4fc9-8a62-bbd4cdadaa25' AS `id`, 'Galaxie blanc' AS `label`
	UNION ALL SELECT '055bb616-7693-4c3a-9856-bc63392474e8', 'Galaxie violet'
	UNION ALL SELECT 'fd3e62be-d45b-4fec-8b0a-fe7b5cb37c70', 'Galaxie rouge'
	UNION ALL SELECT '9e3dd810-0a9e-48c8-a867-e6ff7df72daa', 'Galaxie orange'
	UNION ALL SELECT '600b8b52-942f-4da6-ad95-aefc77227b7a', 'Galaxie vert'
	UNION ALL SELECT 'da3bd2f2-f300-4eaa-9fd3-825eab29c342', 'Galaxie jaune'
	UNION ALL SELECT '1cbbab97-e4ba-417e-896d-06fe8378ca88', 'Débutant'
	UNION ALL SELECT 'b9133e0e-0cb7-432a-81cb-9adc2e9fec8e', 'Intermédiaire'
	UNION ALL SELECT '71dff435-fbe1-45cb-98b7-e6a4cd87611f', 'Confirmé'
	UNION ALL SELECT '98a0358d-5027-49da-aaae-50f3fadc649c', 'Compétition'
) AS d ON d.`id` = l.`id` AND d.`label` = l.`label`;
--> statement-breakpoint
UPDATE `levels`
SET `active` = 0, `updated_at` = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE `active` = 1
  AND `id` IN (SELECT `id` FROM `__old_default_levels`)
  AND (EXISTS (SELECT 1 FROM `students` WHERE `level_id` = `levels`.`id`)
    OR EXISTS (SELECT 1 FROM `groups` WHERE `level_id` = `levels`.`id`));
--> statement-breakpoint
DELETE FROM `levels`
WHERE `id` IN (SELECT `id` FROM `__old_default_levels`)
  AND NOT EXISTS (SELECT 1 FROM `students` WHERE `level_id` = `levels`.`id`)
  AND NOT EXISTS (SELECT 1 FROM `groups` WHERE `level_id` = `levels`.`id`);
--> statement-breakpoint
DROP TABLE `__old_default_levels`;
--> statement-breakpoint
DROP TRIGGER `levels_archived_delete`;
--> statement-breakpoint
CREATE TABLE `__new_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`season_id` text NOT NULL,
	`name` text NOT NULL,
	`level_id` text,
	`min_age` integer,
	`max_age` integer,
	`max_size` integer,
	`active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`season_id`) REFERENCES `seasons`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`level_id`) REFERENCES `levels`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "groups_max_size_check" CHECK("max_size" is null or "max_size" > 0),
	CONSTRAINT "groups_age_range_check" CHECK("min_age" is null or "max_age" is null or "min_age" <= "max_age")
);
--> statement-breakpoint
INSERT INTO `__new_groups`("id", "season_id", "name", "level_id", "min_age", "max_age", "max_size", "active", "created_at", "updated_at") SELECT "id", "season_id", "name", "level_id", "min_age", "max_age", "max_size", "active", "created_at", "updated_at" FROM `groups`;
--> statement-breakpoint
CREATE TABLE `__new_group_students` (
	`id` text PRIMARY KEY NOT NULL,
	`group_id` text NOT NULL,
	`student_id` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`group_id`) REFERENCES `__new_groups`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_group_students`("id", "group_id", "student_id", "created_at", "updated_at") SELECT "id", "group_id", "student_id", "created_at", "updated_at" FROM `group_students`;
--> statement-breakpoint
CREATE TABLE `__new_lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`season_id` text NOT NULL,
	`weekday` integer NOT NULL,
	`start_time` text NOT NULL,
	`duration_minutes` integer NOT NULL,
	`court_id` text NOT NULL,
	`group_id` text NOT NULL,
	`instructor_id` text NOT NULL,
	`effective_from` text NOT NULL,
	`effective_to` text,
	`previous_lesson_id` text,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`season_id`) REFERENCES `seasons`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`court_id`) REFERENCES `courts`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`group_id`) REFERENCES `__new_groups`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`instructor_id`) REFERENCES `instructors`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`previous_lesson_id`) REFERENCES `__new_lessons`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "lessons_weekday_check" CHECK(weekday between 1 and 7),
	CONSTRAINT "lessons_duration_check" CHECK("duration_minutes" > 0 and "duration_minutes" % 15 = 0),
	CONSTRAINT "lessons_effective_check" CHECK("effective_to" is null or "effective_from" <= "effective_to")
);
--> statement-breakpoint
-- Contrôle des clés étrangères en fin d'instruction : un cours peut désigner une version
-- précédente copiée après lui.
INSERT INTO `__new_lessons`("id", "season_id", "weekday", "start_time", "duration_minutes", "court_id", "group_id", "instructor_id", "effective_from", "effective_to", "previous_lesson_id", "note", "created_at", "updated_at") SELECT "id", "season_id", "weekday", "start_time", "duration_minutes", "court_id", "group_id", "instructor_id", "effective_from", "effective_to", "previous_lesson_id", "note", "created_at", "updated_at" FROM `lessons`;
--> statement-breakpoint
CREATE TABLE `__new_lesson_exceptions` (
	`id` text PRIMARY KEY NOT NULL,
	`season_id` text NOT NULL,
	`kind` text NOT NULL,
	`lesson_id` text,
	`occurrence_date` text,
	`date` text,
	`start_time` text,
	`duration_minutes` integer,
	`court_id` text,
	`instructor_id` text,
	`group_id` text,
	`cancellation_reason` text,
	`cancellation_note` text,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	FOREIGN KEY (`season_id`) REFERENCES `seasons`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`lesson_id`) REFERENCES `__new_lessons`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`court_id`) REFERENCES `courts`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`instructor_id`) REFERENCES `instructors`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`group_id`) REFERENCES `__new_groups`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "lesson_exceptions_kind_check" CHECK(kind in ('modification', 'cancellation', 'replacement', 'one_off')),
	CONSTRAINT "lesson_exceptions_reason_check" CHECK("cancellation_reason" is null or cancellation_reason in ('rain', 'instructor_absent', 'other')),
	CONSTRAINT "lesson_exceptions_target_check" CHECK(("kind" = 'one_off' and "lesson_id" is null and "date" is not null)
        or ("kind" <> 'one_off' and "lesson_id" is not null and "occurrence_date" is not null))
);
--> statement-breakpoint
INSERT INTO `__new_lesson_exceptions`("id", "season_id", "kind", "lesson_id", "occurrence_date", "date", "start_time", "duration_minutes", "court_id", "instructor_id", "group_id", "cancellation_reason", "cancellation_note", "note", "created_at", "updated_at") SELECT "id", "season_id", "kind", "lesson_id", "occurrence_date", "date", "start_time", "duration_minutes", "court_id", "instructor_id", "group_id", "cancellation_reason", "cancellation_note", "note", "created_at", "updated_at" FROM `lesson_exceptions`;
--> statement-breakpoint
-- Plus aucune table ne désigne les anciennes : leur suppression n'efface rien d'autre.
DROP TABLE `lesson_exceptions`;
--> statement-breakpoint
-- Supprimer `lessons` vide d'abord `previous_lesson_id` (ON DELETE SET NULL sur elle-même), ce
-- que `lessons_archived_update` refuserait dans une saison archivée : il est retiré avant (il
-- disparaîtrait avec la table, et il est recréé plus bas).
DROP TRIGGER `lessons_archived_update`;
--> statement-breakpoint
DROP TABLE `lessons`;
--> statement-breakpoint
DROP TABLE `group_students`;
--> statement-breakpoint
DROP TABLE `groups`;
--> statement-breakpoint
ALTER TABLE `__new_groups` RENAME TO `groups`;
--> statement-breakpoint
ALTER TABLE `__new_group_students` RENAME TO `group_students`;
--> statement-breakpoint
ALTER TABLE `__new_lessons` RENAME TO `lessons`;
--> statement-breakpoint
ALTER TABLE `__new_lesson_exceptions` RENAME TO `lesson_exceptions`;
--> statement-breakpoint
CREATE INDEX `groups_season_idx` ON `groups` (`season_id`);
--> statement-breakpoint
CREATE UNIQUE INDEX `group_students_unique_idx` ON `group_students` (`group_id`,`student_id`);
--> statement-breakpoint
CREATE INDEX `group_students_student_idx` ON `group_students` (`student_id`);
--> statement-breakpoint
CREATE INDEX `lessons_season_idx` ON `lessons` (`season_id`);
--> statement-breakpoint
CREATE INDEX `lessons_court_idx` ON `lessons` (`court_id`);
--> statement-breakpoint
CREATE INDEX `lessons_group_idx` ON `lessons` (`group_id`);
--> statement-breakpoint
CREATE INDEX `lessons_instructor_idx` ON `lessons` (`instructor_id`);
--> statement-breakpoint
CREATE INDEX `lesson_exceptions_season_idx` ON `lesson_exceptions` (`season_id`);
--> statement-breakpoint
CREATE INDEX `lesson_exceptions_lesson_idx` ON `lesson_exceptions` (`lesson_id`,`occurrence_date`);
--> statement-breakpoint
CREATE INDEX `lesson_exceptions_date_idx` ON `lesson_exceptions` (`date`);
--> statement-breakpoint

-- Déclencheurs de lecture seule (identiques à 0004 et 0005).
CREATE TRIGGER `groups_archived_insert` BEFORE INSERT ON `groups`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = NEW.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `groups_archived_update` BEFORE UPDATE ON `groups`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  OR (SELECT `status` FROM `seasons` WHERE `id` = NEW.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `groups_archived_delete` BEFORE DELETE ON `groups`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `group_students_archived_insert` BEFORE INSERT ON `group_students`
WHEN (SELECT s.`status` FROM `groups` g JOIN `seasons` s ON s.`id` = g.`season_id`
      WHERE g.`id` = NEW.`group_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `group_students_archived_update` BEFORE UPDATE ON `group_students`
WHEN (SELECT s.`status` FROM `groups` g JOIN `seasons` s ON s.`id` = g.`season_id`
      WHERE g.`id` = OLD.`group_id`) = 'archived'
  OR (SELECT s.`status` FROM `groups` g JOIN `seasons` s ON s.`id` = g.`season_id`
      WHERE g.`id` = NEW.`group_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `group_students_archived_delete` BEFORE DELETE ON `group_students`
WHEN (SELECT s.`status` FROM `groups` g JOIN `seasons` s ON s.`id` = g.`season_id`
      WHERE g.`id` = OLD.`group_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `student_erasures` WHERE `student_id` = OLD.`student_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `lessons_archived_insert` BEFORE INSERT ON `lessons`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = NEW.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `lessons_archived_update` BEFORE UPDATE ON `lessons`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  OR (SELECT `status` FROM `seasons` WHERE `id` = NEW.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `lessons_archived_delete` BEFORE DELETE ON `lessons`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `lesson_exceptions_archived_insert` BEFORE INSERT ON `lesson_exceptions`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = NEW.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `lesson_exceptions_archived_update` BEFORE UPDATE ON `lesson_exceptions`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  OR (SELECT `status` FROM `seasons` WHERE `id` = NEW.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `lesson_exceptions_archived_delete` BEFORE DELETE ON `lesson_exceptions`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
CREATE TRIGGER `levels_archived_delete` BEFORE DELETE ON `levels`
WHEN EXISTS (SELECT 1 FROM `groups` g JOIN `seasons` s ON s.`id` = g.`season_id`
             WHERE g.`level_id` = OLD.`id` AND s.`status` = 'archived')
  OR EXISTS (SELECT 1 FROM `students` st JOIN `seasons` s ON s.`id` = st.`season_id`
             WHERE st.`level_id` = OLD.`id` AND s.`status` = 'archived')
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
