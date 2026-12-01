-- Courts réservés aux cours (docs/SPECS.md §3.1, contrôle §7) : réglage facultatif de la saison,
-- vide = pas de contrôle. Simple ajout de colonne : aucune table n'est recréée, les déclencheurs
-- de lecture seule (0004) restent en place. Le contrôle « 1 ou plus » est posé sur la colonne
-- (un contrôle de table imposerait de recréer `seasons`, dont dépendent toutes les tables).

ALTER TABLE `seasons` ADD `lesson_courts_max` integer CONSTRAINT "seasons_lesson_courts_max_check" CHECK(lesson_courts_max IS NULL OR lesson_courts_max >= 1);
