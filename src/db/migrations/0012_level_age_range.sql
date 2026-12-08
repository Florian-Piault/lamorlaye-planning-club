-- Tranche d'âge des niveaux (docs/SPECS.md §3.5 bis, lot L33) : âge minimal et âge maximal
-- facultatifs ; les niveaux existants restent sans tranche. Simple ajout de colonnes : `levels`
-- n'est pas recréée (groupes et élèves la référencent, et le déclencheur de lecture seule de
-- 0005 resterait à reposer). Le contrôle « minimum ≤ maximum » de la tranche du groupe est posé
-- sur la colonne `max_age`, comme en 0007 (un contrôle de table imposerait de recréer la
-- table) ; le snapshot Drizzle ne le décrit pas.

ALTER TABLE `levels` ADD `min_age` integer;
--> statement-breakpoint
ALTER TABLE `levels` ADD `max_age` integer CONSTRAINT "levels_age_range_check" CHECK(min_age IS NULL OR max_age IS NULL OR min_age <= max_age);
