/**
 * Suppression d'une saison (docs/SPECS.md §8.1, `.plan/suppression-saison/spec.md`) :
 * récapitulatif de ce qui part, élèves inscrits dans aucune autre saison,
 * conséquence sur la saison en cours et nom à retaper.
 */
import { isSameStudent, nameKey, type StudentIdentityInput } from "./duplicates";

/** Fiches supprimées avec la saison. */
export interface SeasonDeletionCounts {
  courts: number;
  instructors: number;
  groups: number;
  students: number;
  /** Cours du planning habituel (les changements d'une semaine précise ne sont pas comptés). */
  lessons: number;
  closures: number;
  /** Élèves de la saison inscrits dans aucune autre saison : leurs fiches seront perdues. */
  ownStudents: number;
}

/**
 * Élèves de `own` qui ne correspondent à aucune fiche de `others`, selon la
 * règle des doublons (§7) : même nom et prénom sans casse ni accents, et même
 * date de naissance si les deux sont connues.
 */
export function studentsInNoOtherSeason<T extends StudentIdentityInput>(
  own: readonly T[],
  others: readonly StudentIdentityInput[],
): T[] {
  const byName = new Map<string, StudentIdentityInput[]>();
  for (const other of others) {
    const key = nameKey(other);
    const list = byName.get(key);
    if (list) list.push(other);
    else byName.set(key, [other]);
  }
  return own.filter(
    (student) => !(byName.get(nameKey(student)) ?? []).some((o) => isSameStudent(student, o)),
  );
}

const count = (value: number, singular: string, plural = `${singular}s`) =>
  `${value} ${value > 1 ? plural : singular}`;

/**
 * Récapitulatif chiffré, sans les lignes à zéro :
 * « 4 courts, 6 moniteurs, 18 groupes, 112 élèves, 54 cours, 3 fermetures » ;
 * `null` pour une saison vide.
 */
export function deletionSummary(counts: SeasonDeletionCounts): string | null {
  const parts = [
    [counts.courts, "court"],
    [counts.instructors, "moniteur"],
    [counts.groups, "groupe"],
    [counts.students, "élève"],
    [counts.lessons, "cours", "cours"],
    [counts.closures, "fermeture"],
  ] as const;
  const shown = parts
    .filter(([value]) => value > 0)
    .map(([value, singular, plural]) => count(value, singular, plural));
  return shown.length > 0 ? shown.join(", ") : null;
}

/**
 * « dont 9 inscrits dans aucune autre saison : leurs fiches seront perdues » ;
 * `null` si tous les élèves ont une fiche dans une autre saison.
 */
export function ownStudentsLine(ownStudents: number): string | null {
  if (ownStudents <= 0) return null;
  return ownStudents > 1
    ? `dont ${ownStudents} inscrits dans aucune autre saison : leurs fiches seront perdues`
    : "dont 1 inscrit dans aucune autre saison : sa fiche sera perdue";
}

interface SeasonRef {
  id: string;
  name: string;
  startDate: string;
  status: "active" | "archived";
}

/**
 * Saison remise en cours si `deleted` est la saison en cours : la saison
 * terminée la plus récente (date de début la plus tardive, puis nom) ; `null`
 * pour une saison terminée ou s'il n'en reste aucune.
 */
export function seasonToReactivate<T extends SeasonRef>(
  deleted: SeasonRef,
  seasons: readonly T[],
): T | null {
  if (deleted.status !== "active") return null;
  const archived = seasons
    .filter((s) => s.id !== deleted.id && s.status === "archived")
    .sort((a, b) => b.startDate.localeCompare(a.startDate) || a.name.localeCompare(b.name));
  return archived[0] ?? null;
}

/**
 * Conséquence sur la saison en cours, ou `null` (saison terminée supprimée) :
 * « La saison « 2025-2026 » redeviendra la saison en cours, et modifiable. »,
 * « Le club n'aura plus de saison : il faudra en créer une. »
 */
export function deletionConsequence(
  deleted: SeasonRef,
  seasons: readonly SeasonRef[],
): string | null {
  if (deleted.status !== "active") return null;
  const next = seasonToReactivate(deleted, seasons);
  return next
    ? `La saison « ${next.name} » redeviendra la saison en cours, et modifiable.`
    : "Le club n'aura plus de saison : il faudra en créer une.";
}

/** Nom retapé : espaces de début et de fin ignorés, casse respectée. */
export function confirmsSeasonName(typed: string, name: string): boolean {
  return typed.trim() !== "" && typed.trim() === name.trim();
}
