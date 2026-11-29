/**
 * Aide à la composition d'un groupe (docs/SPECS.md §8) : compatibilité des
 * élèves avec les cours du groupe dans le planning habituel, à sa date de
 * référence (disponibilités et, v1.3, durée payée), et répartition du groupe.
 * Les règles (`incompatibleLessons`, `mismatchedDurationLessons`) sont celles
 * du domaine ; ce module n'en fait que la présentation (ordre des candidats,
 * bulle, alerte, ligne de répartition).
 */
import type { StudentCategory, StudentSex } from "@/db/schema";
import {
  incompatibleLessons,
  mismatchedDurationLessons,
  type WeeklyRange,
  type WeeklySlot,
} from "@/domain/availability";
import { type LessonRecord, lessonsInEffect } from "@/domain/occurrences";
import { minutesToTime, timeToMinutes, weekdayLabel } from "@/domain/time";
import { hoursLabel } from "@/features/planning/grid/geometry";
import { semaineTypeDate } from "@/features/planning/grid/view";

/** Créneau d'un cours du groupe, avec son libellé (« mercredi 14:00–15:00 »). */
export interface LessonRange extends WeeklyRange {
  label: string;
}

/**
 * Cours du groupe tels que les montre le planning habituel : versions en
 * vigueur aujourd'hui, date ramenée dans la saison (comme la grille). Après
 * « Appliquer à partir de cette semaine », seule la version en vigueur compte.
 */
export function groupLessonRanges(
  lessons: readonly LessonRecord[],
  season: { startDate: string; endDate: string },
  today: string,
): LessonRange[] {
  return lessonsInEffect(lessons, semaineTypeDate(season, today)).map((lesson) => {
    const start = timeToMinutes(lesson.startTime);
    const end = start + lesson.durationMinutes;
    return {
      weekday: lesson.weekday,
      start,
      end,
      label: `${weekdayLabel(lesson.weekday).toLowerCase()} ${minutesToTime(start)}–${minutesToTime(end)}`,
    };
  });
}

/**
 * Cours qui coincent pour l'élève, en mots (« mercredi 14:00–15:00 ») : vide
 * s'il est compatible (élève sans plage, groupe sans cours compris).
 */
export function blockingLessons(
  slots: readonly WeeklySlot[],
  lessons: readonly LessonRange[],
): string[] {
  return incompatibleLessons(slots, lessons).map((lesson) => lesson.label);
}

/** Cours qui coincent, joints : « mercredi 14:00–15:00, samedi 10:00–11:00 ». */
export function blockingSummary(blocking: readonly string[]): string {
  return blocking.join(", ");
}

/** Texte de la bulle du badge et du nom accessible de l'option. */
export function blockingText(blocking: readonly string[]): string {
  return `Hors disponibilités : ${blockingSummary(blocking)}`;
}

/**
 * Élèves proposés par la recherche : les compatibles en tête, l'ordre reçu
 * (alphabétique) gardé dans chaque catégorie, puis coupés à `max`. Le tri
 * précède la coupe : un compatible loin dans l'alphabet reste proposé.
 */
export function rankCandidates<T>(
  found: readonly T[],
  isCompatible: (item: T) => boolean,
  max: number,
): T[] {
  return [...found.filter(isCompatible), ...found.filter((item) => !isCompatible(item))].slice(
    0,
    max,
  );
}

interface MemberName {
  firstName: string;
  lastName: string;
}

/** Tri du planning (§7) : nom puis prénom, à la française (accents compris). */
const byName = (a: MemberName, b: MemberName) =>
  a.lastName.localeCompare(b.lastName, "fr") || a.firstName.localeCompare(b.firstName, "fr");

/**
 * Alerte de la composition : « 2 élèves hors disponibilités : Léa Martin,
 * Tom Petit », ou rien. Même texte que l'avertissement du planning (§7) :
 * `domain/conflicts.ts` n'en exporte ni le message ni le tri, d'où cette copie.
 */
export function unavailableMembersMessage(members: readonly MemberName[]): string | null {
  if (members.length === 0) return null;
  const names = [...members]
    .sort(byName)
    .map((m) => `${m.firstName} ${m.lastName}`)
    .join(", ");
  const count = members.length === 1 ? "1 élève" : `${members.length} élèves`;
  return `${count} hors disponibilités : ${names}`;
}

// ---------------------------------------------------------------------------
// Durée payée (v1.3, « hors durée »)
// ---------------------------------------------------------------------------

/**
 * Durée à l'écriture du glossaire (« Durée payée ») : « 1h », « 1h30 », comme
 * les heures de la grille (`hoursLabel`) ; « 45 min » sous l'heure.
 */
export function shortDuration(minutes: number): string {
  return minutes < 60 ? `${minutes} min` : hoursLabel(minutes);
}

/** Durées distinctes des cours, de la plus courte à la plus longue : « 1h, 1h30 ». */
function durationsOf(lessons: readonly WeeklyRange[]): string {
  return [...new Set(lessons.map((l) => l.end - l.start))]
    .sort((a, b) => a - b)
    .map(shortDuration)
    .join(", ");
}

/**
 * Durées des cours qui diffèrent de la durée payée de l'élève (« 1h ») ;
 * `null` si elles s'accordent, si l'élève n'a pas de durée payée ou si le
 * groupe n'a pas de cours.
 */
export function mismatchedDuration(
  paidMinutes: number | null | undefined,
  lessons: readonly WeeklyRange[],
): string | null {
  const mismatched = mismatchedDurationLessons(paidMinutes, lessons);
  return mismatched.length === 0 ? null : durationsOf(mismatched);
}

/** Texte de la bulle du badge « durée différente » et du nom accessible de l'option. */
export function durationText(paidMinutes: number, lessonDurations: string): string {
  return `Durée différente : ${shortDuration(paidMinutes)} payée, cours de ${lessonDurations}`;
}

/**
 * Ligne toujours visible sous le candidat hors durée (« Durée payée : 1h30,
 * cours de 1h ») : lisible en parcourant la liste au clavier, sans survol.
 */
export function durationLine(paidMinutes: number, lessonDurations: string): string {
  return `Durée payée : ${shortDuration(paidMinutes)}, cours de ${lessonDurations}`;
}

interface MemberDuration extends MemberName {
  paidMinutes: number | null;
}

/**
 * Alerte de la composition : « 2 élèves à durée différente des cours (1h) :
 * Léa Martin (1h30), Tom Petit (1h30) », ou rien. Noms triés comme dans
 * l'alerte « hors disponibilités ».
 */
export function mismatchedDurationMembersMessage(
  members: readonly MemberDuration[],
  lessons: readonly WeeklyRange[],
): string | null {
  const concerned = members.filter(
    (m): m is MemberDuration & { paidMinutes: number } =>
      mismatchedDuration(m.paidMinutes, lessons) !== null,
  );
  if (concerned.length === 0) return null;
  const names = [...concerned]
    .sort(byName)
    .map((m) => `${m.firstName} ${m.lastName} (${shortDuration(m.paidMinutes)})`)
    .join(", ");
  const count = concerned.length === 1 ? "1 élève" : `${concerned.length} élèves`;
  return `${count} à durée différente des cours (${durationsOf(lessons)}) : ${names}`;
}

// ---------------------------------------------------------------------------
// Répartition (v1.3)
// ---------------------------------------------------------------------------

/** « 1 fille », « 3 filles » ; rien pour zéro. */
function counted(count: number, singular: string, plural: string): string | null {
  if (count === 0) return null;
  return `${count} ${count === 1 ? singular : plural}`;
}

interface MemberProfile {
  sex: StudentSex | null;
  category: StudentCategory | null;
}

/**
 * Ligne de répartition du groupe : « 2 filles, 1 garçon · 3 enfants ». Seules
 * les valeurs renseignées comptent ; chaîne vide si aucune ne l'est.
 */
export function compositionBreakdown(members: readonly MemberProfile[]): string {
  const count = (keep: (member: MemberProfile) => boolean) => members.filter(keep).length;
  const sexes = [
    counted(
      count((m) => m.sex === "F"),
      "fille",
      "filles",
    ),
    counted(
      count((m) => m.sex === "M"),
      "garçon",
      "garçons",
    ),
  ];
  const categories = [
    counted(
      count((m) => m.category === "child"),
      "enfant",
      "enfants",
    ),
    counted(
      count((m) => m.category === "adult"),
      "adulte",
      "adultes",
    ),
  ];
  return [sexes, categories]
    .map((part) => part.filter((text) => text !== null).join(", "))
    .filter((part) => part !== "")
    .join(" · ");
}
