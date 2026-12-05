-- Taille des groupes (docs/SPECS.md §3.1) : taille visée par la composition des groupes,
-- enfants (4) et adultes (6). Deux entiers obligatoires, de 1 à 99 ; les saisons existantes
-- reçoivent les valeurs par défaut. Simple ajout de colonnes : aucune table n'est recréée, les
-- déclencheurs de lecture seule (0004) restent en place. Les contrôles « de 1 à 99 » sont posés
-- sur les colonnes, comme en 0007 (un contrôle de table imposerait de recréer `seasons`, dont
-- dépendent toutes les tables) ; le snapshot Drizzle ne les décrit pas.

ALTER TABLE `seasons` ADD `child_group_size` integer DEFAULT 4 NOT NULL CONSTRAINT "seasons_child_group_size_check" CHECK(child_group_size BETWEEN 1 AND 99);
--> statement-breakpoint
ALTER TABLE `seasons` ADD `adult_group_size` integer DEFAULT 6 NOT NULL CONSTRAINT "seasons_adult_group_size_check" CHECK(adult_group_size BETWEEN 1 AND 99);
