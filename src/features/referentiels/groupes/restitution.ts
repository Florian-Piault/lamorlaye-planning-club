/**
 * Restitution de la liste des groupes (docs/SPECS.md §8, lot L26) : compteur,
 * filtre « Niveau », décompte par niveau et groupes sans cours.
 */
import { isDateInRange } from "@/domain/dates";
import { semaineTypeDate } from "@/features/planning/grid/view";

/** Valeur du filtre « Niveau » pour les groupes sans niveau. */
export const NO_LEVEL = "sans-niveau";

export interface LevelGroup {
  levelId: string | null;
  levelLabel: string | null;
}

/** Le groupe passe-t-il le filtre « Niveau » ("" = tous les niveaux) ? */
export function matchesLevel(group: LevelGroup, filter: string): boolean {
  if (filter === "") return true;
  if (filter === NO_LEVEL) return group.levelId === null;
  return group.levelId === filter;
}

export interface LevelCount {
  /** Identifiant du niveau, ou `NO_LEVEL`. */
  key: string;
  label: string;
  count: number;
}

/**
 * Nombre de groupes par niveau, dans l'ordre du référentiel, « Sans niveau »
 * en dernier ; un niveau sans groupe n'apparaît pas.
 */
export function countByLevel(
  groups: readonly LevelGroup[],
  levels: readonly { id: string; sortOrder: number }[],
): LevelCount[] {
  const order = new Map(levels.map((l) => [l.id, l.sortOrder]));
  const counts = new Map<string, LevelCount>();
  for (const group of groups) {
    const key = group.levelId ?? NO_LEVEL;
    const entry = counts.get(key) ?? {
      key,
      label: group.levelId ? (group.levelLabel ?? "") : "Sans niveau",
      count: 0,
    };
    entry.count += 1;
    counts.set(key, entry);
  }
  const rank = (key: string) =>
    key === NO_LEVEL ? Number.POSITIVE_INFINITY : (order.get(key) ?? Number.MAX_SAFE_INTEGER);
  return [...counts.values()].sort(
    (a, b) => rank(a.key) - rank(b.key) || a.label.localeCompare(b.label, "fr"),
  );
}

export interface LevelOption {
  /** "" pour tous les niveaux, identifiant du niveau, ou `NO_LEVEL`. */
  value: string;
  label: string;
}

/**
 * Choix du filtre « Niveau » : « Tous les niveaux », les niveaux actifs et les
 * archivés encore portés par un groupe (dans l'ordre de `levels`), puis
 * « Sans niveau » seulement s'il existe un groupe sans niveau.
 */
export function levelFilterOptions(
  levels: readonly { id: string; label: string; active: boolean }[],
  counts: readonly LevelCount[],
): LevelOption[] {
  const used = new Set(counts.map((c) => c.key));
  return [
    { value: "", label: "Tous les niveaux" },
    ...levels
      .filter((l) => l.active || used.has(l.id))
      .map((l) => ({ value: l.id, label: l.label })),
    ...(used.has(NO_LEVEL) ? [{ value: NO_LEVEL, label: "Sans niveau" }] : []),
  ];
}

/**
 * Filtre réellement appliqué : un choix qui n'est plus proposé (dernier groupe
 * du niveau supprimé) revient à tous les niveaux, comme l'affiche la liste.
 */
export function currentLevelFilter(filter: string, options: readonly LevelOption[]): string {
  return options.some((o) => o.value === filter) ? filter : "";
}

/** Décompte affiché sous le filtre : « Mini tennis 3 · Initiation 2 ». */
export function describeLevelCounts(counts: readonly LevelCount[]): string {
  return counts.map((c) => `${c.label} ${c.count}`).join(" · ");
}

/** Compteur de la liste : « 5 groupes », « 1 groupe », ou « 3 sur 5 » une fois filtrée. */
export function describeGroupCount(shown: number, total: number): string {
  if (shown !== total) return `${shown} sur ${total}`;
  return `${total} groupe${total > 1 ? "s" : ""}`;
}

export interface LessonPeriod {
  groupId: string;
  effectiveFrom: string;
  effectiveTo: string | null;
}

/**
 * Groupes qui ont au moins un cours au planning habituel, à sa date de
 * référence (aujourd'hui ramené dans la saison, comme la grille) ; les autres
 * portent l'indicateur « Aucun cours ».
 */
export function groupsWithLessons(
  lessons: readonly LessonPeriod[],
  season: { startDate: string; endDate: string },
  today: string,
): Set<string> {
  const date = semaineTypeDate(season, today);
  return new Set(
    lessons
      .filter((l) => isDateInRange(date, l.effectiveFrom, l.effectiveTo))
      .map((l) => l.groupId),
  );
}
