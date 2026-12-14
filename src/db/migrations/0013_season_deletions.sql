-- Suppression d'une saison (docs/SPECS.md §8.1) : exception au verrou des saisons terminées (0004).
-- La saison à supprimer est inscrite dans `season_deletions`, puis ses lignes et elle-même sont
-- supprimées, la saison terminée la plus récente éventuellement remise en cours, et l'inscription
-- retirée, dans une seule transaction : la table est toujours vide hors transaction.
-- Les déclencheurs de suppression consultent la table, comme `student_erasures` pour l'effacement
-- d'un élève ; celui de modification des saisons n'autorise que le passage « terminée » → « en cours »,
-- sans autre changement, pendant une suppression ; celui de modification des cours, la seule
-- modification que provoque leur suppression (version précédente vidée, rien d'autre). Aucune
-- table n'est recréée.

CREATE TABLE `season_deletions` (
	`id` text PRIMARY KEY NOT NULL,
	`season_id` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) NOT NULL
);
--> statement-breakpoint

-- Saisons : suppression d'une saison inscrite ; remise en cours de la précédente, sans autre
-- changement que le statut et `updated_at`. Une colonne ajoutée plus tard à `seasons` devra être
-- ajoutée à la liste ci-dessous (en recréant ce déclencheur), sinon elle resterait modifiable
-- pendant la remise en cours.
DROP TRIGGER `seasons_archived_update`;
--> statement-breakpoint
CREATE TRIGGER `seasons_archived_update` BEFORE UPDATE ON `seasons`
WHEN OLD.`status` = 'archived'
  AND NOT (
    NEW.`status` = 'active'
    AND EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` <> OLD.`id`)
    AND NEW.`id` IS OLD.`id`
    AND NEW.`name` IS OLD.`name`
    AND NEW.`start_date` IS OLD.`start_date`
    AND NEW.`end_date` IS OLD.`end_date`
    AND NEW.`display_start_time` IS OLD.`display_start_time`
    AND NEW.`display_end_time` IS OLD.`display_end_time`
    AND NEW.`displayed_days` IS OLD.`displayed_days`
    AND NEW.`lesson_courts_max` IS OLD.`lesson_courts_max`
    AND NEW.`child_group_size` IS OLD.`child_group_size`
    AND NEW.`adult_group_size` IS OLD.`adult_group_size`
    AND NEW.`created_at` IS OLD.`created_at`
  )
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `seasons_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `seasons_archived_delete` BEFORE DELETE ON `seasons`
WHEN OLD.`status` = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint

-- Tables rattachées directement à la saison.
DROP TRIGGER `courts_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `courts_archived_delete` BEFORE DELETE ON `courts`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`season_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `instructors_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `instructors_archived_delete` BEFORE DELETE ON `instructors`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`season_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `groups_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `groups_archived_delete` BEFORE DELETE ON `groups`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`season_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `students_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `students_archived_delete` BEFORE DELETE ON `students`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `student_erasures` WHERE `student_id` = OLD.`id`)
  AND NOT EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`season_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `lessons_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `lessons_archived_delete` BEFORE DELETE ON `lessons`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`season_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
-- Supprimer un cours vide la version précédente des cours suivants (`previous_lesson_id`, clé
-- étrangère `set null`) : pendant la suppression de leur saison, seule cette modification est
-- permise (lien vidé, aucune autre colonne modifiée). Une colonne ajoutée plus tard à `lessons`
-- devra être ajoutée à la liste ci-dessous.
DROP TRIGGER `lessons_archived_update`;
--> statement-breakpoint
CREATE TRIGGER `lessons_archived_update` BEFORE UPDATE ON `lessons`
WHEN ((SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
   OR (SELECT `status` FROM `seasons` WHERE `id` = NEW.`season_id`) = 'archived')
  AND NOT (
    NEW.`previous_lesson_id` IS NULL
    AND NEW.`id` IS OLD.`id`
    AND NEW.`season_id` IS OLD.`season_id`
    AND NEW.`weekday` IS OLD.`weekday`
    AND NEW.`start_time` IS OLD.`start_time`
    AND NEW.`duration_minutes` IS OLD.`duration_minutes`
    AND NEW.`court_id` IS OLD.`court_id`
    AND NEW.`group_id` IS OLD.`group_id`
    AND NEW.`instructor_id` IS OLD.`instructor_id`
    AND NEW.`effective_from` IS OLD.`effective_from`
    AND NEW.`effective_to` IS OLD.`effective_to`
    AND NEW.`note` IS OLD.`note`
    AND NEW.`created_at` IS OLD.`created_at`
    AND NEW.`updated_at` IS OLD.`updated_at`
    AND EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`season_id`)
  )
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `lesson_exceptions_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `lesson_exceptions_archived_delete` BEFORE DELETE ON `lesson_exceptions`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`season_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `closures_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `closures_archived_delete` BEFORE DELETE ON `closures`
WHEN (SELECT `status` FROM `seasons` WHERE `id` = OLD.`season_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `season_deletions` WHERE `season_id` = OLD.`season_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint

-- Tables rattachées à la saison par un moniteur, un groupe ou un élève.
DROP TRIGGER `instructor_availabilities_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `instructor_availabilities_archived_delete` BEFORE DELETE ON `instructor_availabilities`
WHEN (SELECT s.`status` FROM `instructors` i JOIN `seasons` s ON s.`id` = i.`season_id`
      WHERE i.`id` = OLD.`instructor_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `instructors` i JOIN `season_deletions` d ON d.`season_id` = i.`season_id`
                  WHERE i.`id` = OLD.`instructor_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `instructor_unavailabilities_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `instructor_unavailabilities_archived_delete` BEFORE DELETE ON `instructor_unavailabilities`
WHEN (SELECT s.`status` FROM `instructors` i JOIN `seasons` s ON s.`id` = i.`season_id`
      WHERE i.`id` = OLD.`instructor_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `instructors` i JOIN `season_deletions` d ON d.`season_id` = i.`season_id`
                  WHERE i.`id` = OLD.`instructor_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `group_students_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `group_students_archived_delete` BEFORE DELETE ON `group_students`
WHEN (SELECT s.`status` FROM `groups` g JOIN `seasons` s ON s.`id` = g.`season_id`
      WHERE g.`id` = OLD.`group_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `student_erasures` WHERE `student_id` = OLD.`student_id`)
  AND NOT EXISTS (SELECT 1 FROM `groups` g JOIN `season_deletions` d ON d.`season_id` = g.`season_id`
                  WHERE g.`id` = OLD.`group_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
--> statement-breakpoint
DROP TRIGGER `student_availabilities_archived_delete`;
--> statement-breakpoint
CREATE TRIGGER `student_availabilities_archived_delete` BEFORE DELETE ON `student_availabilities`
WHEN (SELECT s.`status` FROM `students` st JOIN `seasons` s ON s.`id` = st.`season_id`
      WHERE st.`id` = OLD.`student_id`) = 'archived'
  AND NOT EXISTS (SELECT 1 FROM `student_erasures` WHERE `student_id` = OLD.`student_id`)
  AND NOT EXISTS (SELECT 1 FROM `students` st JOIN `season_deletions` d ON d.`season_id` = st.`season_id`
                  WHERE st.`id` = OLD.`student_id`)
BEGIN SELECT RAISE(ABORT, 'Saison archivée : lecture seule.'); END;
