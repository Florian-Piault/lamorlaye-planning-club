/**
 * Propositions de créneaux pour un groupe (docs/SPECS.md §7 bis, v1.3).
 *
 * Fonction pure, sans accès à la base : à partir des élèves du groupe (plages,
 * catégorie, durée payée), des moniteurs et de leurs plages, des cours de la
 * semaine type, des courts actifs, des jours et de l'amplitude affichés et de
 * la limite de courts, elle rend une liste classée de créneaux possibles. Rien
 * n'est créé : le responsable choisit une proposition, qui pré-remplit
 * « Nouveau cours ».
 *
 * Recherche exhaustive au pas de 15 min sur la semaine type (jours × heures ×
 * courts × moniteurs). Un créneau est exclu si aucun moniteur disponible et
 * libre, ou aucun court libre, ne s'y trouve, si la limite de courts serait
 * dépassée, ou si aucun élève du groupe ne peut y venir. Pour un jour et une
 * heure, le premier court libre (ordre des courts) et le premier moniteur
 * disponible et libre (ordre reçu) sont retenus : la qualité d'un créneau ne
 * dépend que du jour et de l'heure.
 */
import type { StudentCategory } from "@/db/schema";
import { type Interval, intervalsOfDay, type WeeklySlot } from "./availability";

/**
 * « Le soir » des adultes : début à 18h ou plus tard. Le club ne l'a pas
 * précisé : valeur isolée ici, à transformer en réglage s'il le demande.
 */
export const EVENING_START = 18 * 60;

/** Jours les plus demandés pour les enfants : mercredi et samedi. */
export const CHILD_PREFERRED_WEEKDAYS: readonly number[] = [3, 6];

/** Pas de la recherche, celui des cours (§3.6). */
export const PROPOSAL_STEP = 15;

/** Nombre maximal de propositions rendues. */
export const MAX_PROPOSALS = 10;

/** Durée proposée quand aucun élève n'a de durée payée. */
export const DEFAULT_PROPOSAL_DURATION = 60;

export interface ProposalStudent {
  id: string;
  firstName: string;
  lastName: string;
  /** Plages hebdomadaires ; aucune plage = disponible partout (§3.5). */
  availabilities: readonly WeeklySlot[];
  /** Catégorie retenue (renseignée, sinon proposée d'après la date de naissance). */
  category: StudentCategory | null;
  paidMinutes: number | null;
}

/** Cours de la semaine type déjà placé (minutes `[start, end[`). */
export interface ProposalLesson {
  weekday: number;
  start: number;
  end: number;
  courtId: string | null;
  instructorId: string | null;
  groupId: string | null;
}

export interface ProposalInput {
  groupId: string;
  students: readonly ProposalStudent[];
  durationMinutes: number;
  /** Courts actifs, dans l'ordre de la saison. */
  courts: readonly { id: string }[];
  /** Moniteurs actifs, dans l'ordre de préférence (en cas d'égalité). */
  instructors: readonly { id: string; availabilities: readonly WeeklySlot[] }[];
  lessons: readonly ProposalLesson[];
  /** Composition de tous les groupes : un élève déjà en cours ne peut pas venir. */
  memberships: readonly { groupId: string; studentId: string }[];
  weekdays: readonly number[];
  /** Amplitude affichée, en minutes. */
  dayStart: number;
  dayEnd: number;
  /** Courts réservés aux cours (réglage de la saison) ; vide = pas de limite. */
  lessonCourtsMax: number | null;
}

export interface Proposal {
  weekday: number;
  start: number;
  end: number;
  courtId: string;
  instructorId: string;
  /** Élèves qui ne pourraient pas venir (hors disponibilités ou déjà en cours). */
  unavailable: ProposalStudent[];
  /** Créneau prioritaire pour la catégorie majoritaire du groupe. */
  preferred: boolean;
}

/** Raison principale quand aucune proposition n'est possible. */
export type NoProposalReason =
  | "no_instructor"
  | "instructors_busy"
  | "no_common_availability"
  | "no_free_court";

export interface ProposalResult {
  proposals: Proposal[];
  /** Raison principale, seulement s'il n'y a aucune proposition. */
  reason: NoProposalReason | null;
  /**
   * Aucun élève du groupe n'a de plage : tout créneau leur convient, les
   * propositions ne sont classées que par priorité.
   */
  unconstrained: boolean;
  /** Catégorie majoritaire du groupe, qui donne les créneaux prioritaires. */
  priority: StudentCategory | null;
}

/** Valeur la plus fréquente ; `null` en cas d'égalité ou sans valeur. */
function majority<T>(values: readonly (T | null)[]): T | null {
  const counts = new Map<T, number>();
  for (const value of values) {
    if (value !== null) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  let best: T | null = null;
  let bestCount = 0;
  let tie = false;
  for (const [value, count] of counts) {
    if (count > bestCount) {
      best = value;
      bestCount = count;
      tie = false;
    } else if (count === bestCount) {
      tie = true;
    }
  }
  return tie ? null : best;
}

/** Durée proposée : la durée payée majoritaire des élèves, sinon 1h (égalité comprise). */
export function proposalDuration(
  students: readonly Pick<ProposalStudent, "paidMinutes">[],
): number {
  return majority(students.map((s) => s.paidMinutes)) ?? DEFAULT_PROPOSAL_DURATION;
}

/** Catégorie majoritaire du groupe ; `null` sans catégorie ou en cas d'égalité. */
export function groupCategory(
  students: readonly Pick<ProposalStudent, "category">[],
): StudentCategory | null {
  return majority(students.map((s) => s.category));
}

/** Le créneau est-il prioritaire pour la catégorie : mercredi et samedi (Enfant), le soir (Adulte) ? */
export function isPreferredSlot(
  priority: StudentCategory | null,
  weekday: number,
  start: number,
): boolean {
  if (priority === "child") return CHILD_PREFERRED_WEEKDAYS.includes(weekday);
  if (priority === "adult") return start >= EVENING_START;
  return false;
}

/**
 * Créneaux d'une durée à examiner, sans les plages de personne : chaque jour
 * affiché (sans doublon, dans l'ordre de la semaine) avec les débuts possibles
 * dans l'amplitude, au pas de 15 min. Commun aux propositions et à la
 * composition (§7 ter).
 */
export function slotGrid(
  window: { weekdays: readonly number[]; dayStart: number; dayEnd: number },
  duration: number,
): { weekdays: number[]; starts: number[] } {
  const starts: number[] = [];
  const first = Math.ceil(window.dayStart / PROPOSAL_STEP) * PROPOSAL_STEP;
  for (let start = first; start + duration <= window.dayEnd; start += PROPOSAL_STEP) {
    starts.push(start);
  }
  return { weekdays: [...new Set(window.weekdays)].sort((a, b) => a - b), starts };
}

/** Nombre maximal de courts distincts occupés à un même instant de `[start, end[`. */
function peakCourts(overlapping: readonly ProposalLesson[], start: number): number {
  let peak = 0;
  for (const instant of [start, ...overlapping.map((l) => Math.max(l.start, start))]) {
    const courts = new Set<string>();
    for (const lesson of overlapping) {
      if (lesson.courtId !== null && lesson.start <= instant && instant < lesson.end) {
        courts.add(lesson.courtId);
      }
    }
    peak = Math.max(peak, courts.size);
  }
  return peak;
}

/** Ordre des propositions : élèves indisponibles, priorité, heure, jour. */
function compareProposals(a: Proposal, b: Proposal): number {
  return (
    a.unavailable.length - b.unavailable.length ||
    Number(b.preferred) - Number(a.preferred) ||
    a.start - b.start ||
    a.weekday - b.weekday
  );
}

/** Propositions classées pour le groupe (10 au plus), ou la raison principale de leur absence. */
export function proposeSlots(input: ProposalInput): ProposalResult {
  const result = rankSlots(input);
  return { ...result, proposals: result.proposals.slice(0, MAX_PROPOSALS) };
}

/**
 * Tous les créneaux possibles pour le groupe, classés, sans plafond : le mode
 * global (`globalProposals.ts`) en compte le nombre pour savoir quel groupe est
 * le plus contraint.
 */
export function rankSlots(input: ProposalInput): ProposalResult {
  const { students, durationMinutes: duration } = input;
  const priority = groupCategory(students);
  const unconstrained = students.every((s) => s.availabilities.length === 0);

  // Groupes de chaque élève : il est déjà pris par tout cours de l'un d'eux.
  const groupsOf = new Map<string, Set<string>>();
  for (const { groupId, studentId } of input.memberships) {
    const set = groupsOf.get(studentId) ?? new Set<string>();
    set.add(groupId);
    groupsOf.set(studentId, set);
  }
  const lessonsByDay = new Map<number, ProposalLesson[]>();
  for (const lesson of input.lessons) {
    const list = lessonsByDay.get(lesson.weekday) ?? [];
    list.push(lesson);
    lessonsByDay.set(lesson.weekday, list);
  }

  const proposals: Proposal[] = [];
  let instructorSomewhere = false;
  let studentSlot = false;
  let instructorAtStudentSlot = false;
  let freeInstructorAtStudentSlot = false;
  const grid = slotGrid(input, duration);
  for (const weekday of grid.weekdays) {
    const dayLessons = lessonsByDay.get(weekday) ?? [];
    // Plages du jour lues une fois par jour, pas à chaque départ (mode global : 60 groupes).
    const instructorsOfDay = input.instructors.map((i) => ({
      instructor: i,
      intervals: intervalsOfDay(i.availabilities, weekday),
    }));
    const studentsOfDay = students.map((s) => ({
      student: s,
      // Aucune plage : disponible partout (§3.5).
      intervals: s.availabilities.length === 0 ? null : intervalsOfDay(s.availabilities, weekday),
    }));
    for (const start of grid.starts) {
      const end = start + duration;
      const covers = (intervals: readonly Interval[]) =>
        intervals.some((i) => i.start <= start && end <= i.end);
      const available = instructorsOfDay
        .filter(({ intervals }) => covers(intervals))
        .map(({ instructor }) => instructor);
      if (available.length > 0) instructorSomewhere = true;
      const overlapping = dayLessons.filter((l) => l.start < end && start < l.end);
      const unavailable = studentsOfDay
        .filter(
          ({ student, intervals }) =>
            (intervals !== null && !covers(intervals)) ||
            overlapping.some((l) => l.groupId !== null && groupsOf.get(student.id)?.has(l.groupId)),
        )
        .map(({ student }) => student);
      if (students.length > 0 && unavailable.length === students.length) continue;
      studentSlot = true;
      if (available.length > 0) instructorAtStudentSlot = true;
      const instructor = available.find((i) => !overlapping.some((l) => l.instructorId === i.id));
      if (!instructor) continue;
      freeInstructorAtStudentSlot = true;
      if (
        input.lessonCourtsMax !== null &&
        peakCourts(overlapping, start) >= input.lessonCourtsMax
      ) {
        continue;
      }
      const court = input.courts.find((c) => !overlapping.some((l) => l.courtId === c.id));
      if (!court) continue;
      proposals.push({
        weekday,
        start,
        end,
        courtId: court.id,
        instructorId: instructor.id,
        unavailable,
        preferred: isPreferredSlot(priority, weekday, start),
      });
    }
  }

  proposals.sort(compareProposals);
  let reason: NoProposalReason | null = null;
  if (proposals.length === 0) {
    if (!instructorSomewhere) reason = "no_instructor";
    else if (!studentSlot) reason = "no_common_availability";
    else if (!instructorAtStudentSlot) reason = "no_instructor";
    else if (!freeInstructorAtStudentSlot) reason = "instructors_busy";
    else reason = "no_free_court";
  }
  return { proposals, reason, unconstrained, priority };
}
