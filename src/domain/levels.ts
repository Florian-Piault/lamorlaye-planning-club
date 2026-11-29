/**
 * Référentiel des niveaux (docs/SPECS.md §3.5 bis) : liste ordonnée et modifiable,
 * pré-remplie avec les niveaux du club (migration `0008_club_levels_optional_max_size`,
 * qui remplace les niveaux Galaxie et adultes de `0002_seed_levels`).
 */
export const DEFAULT_LEVELS: readonly string[] = [
  "Baby tennis",
  "Mini tennis",
  "Initiation",
  "Perfectionnement",
  "Entraînement",
];
