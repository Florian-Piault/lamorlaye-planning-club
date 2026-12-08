/**
 * Fenêtre « Proposer des créneaux » (docs/SPECS.md §7 bis) : préparation des
 * données du moteur (`domain/proposals.ts`) à partir des référentiels et des
 * cours du planning habituel, et mise en mots des propositions. Les règles sont
 * celles du moteur ; ce module n'en fait que la présentation.
 */
import type { Lesson, StudentCategory } from "@/db/schema";
import {
  type GlobalProposalResult,
  proposeForGroups,
  type UnplacedGroupReason,
} from "@/domain/globalProposals";
import type { LessonRecord } from "@/domain/occurrences";
import {
  EVENING_START,
  type NoProposalReason,
  type Proposal,
  type ProposalResult,
  type ProposalStudent,
  proposalDuration,
  proposeSlots,
} from "@/domain/proposals";
import { proposeCategory } from "@/domain/students";
import { minutesToTime, timeToMinutes, weekdayLabel } from "@/domain/time";
import { hoursLabel } from "./grid/geometry";
import { semaineTypeDate, weekLessons } from "./grid/view";
import type { PlanningReferences } from "./references";

/** Ce que le moteur lit : référentiels, cours du planning habituel en vigueur, saison. */
export interface ProposalSource {
  refs: Pick<PlanningReferences, "courts" | "instructors" | "students" | "memberships">;
  /** Cours du planning habituel en vigueur à la date de référence. */
  lessons: readonly Pick<
    LessonRecord,
    "weekday" | "startTime" | "durationMinutes" | "courtId" | "instructorId" | "groupId"
  >[];
  season: {
    startDate: string;
    displayStartTime: string;
    displayEndTime: string;
    displayedDays: readonly number[];
    lessonCourtsMax: number | null;
  };
}

/**
 * Données du calcul : les cours du planning habituel en vigueur à sa date de
 * référence (aujourd'hui, ramené dans la saison, comme sur la grille). Un cours
 * arrêté ou pas encore commencé ne prend ni court ni moniteur.
 */
export function proposalSourceOn(
  refs: ProposalSource["refs"],
  lessons: readonly Lesson[],
  season: ProposalSource["season"] & { endDate: string },
  today: string,
): ProposalSource {
  return { refs, lessons: weekLessons(lessons, semaineTypeDate(season, today)), season };
}

/** Choix d'une proposition : valeurs du panneau « Nouveau cours ». */
export interface ProposalChoice {
  groupId: string;
  weekday: number;
  start: number;
  durationMinutes: number;
  courtId: string;
  instructorId: string;
}

/**
 * Élèves du groupe tels que les voit le moteur : la catégorie renseignée,
 * sinon celle que propose la date de naissance (comme la fiche élève).
 */
export function groupProposalStudents(source: ProposalSource, groupId: string): ProposalStudent[] {
  const members = new Set(
    source.refs.memberships.filter((m) => m.groupId === groupId).map((m) => m.studentId),
  );
  return source.refs.students
    .filter((s) => members.has(s.id))
    .map((s) => ({
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      availabilities: s.availabilities,
      category: s.category ?? proposeCategory(s.birthDate, source.season.startDate),
      paidMinutes: s.paidMinutes,
    }));
}

/** Durée proposée à l'ouverture : la durée payée majoritaire, sinon 1h. */
export function initialProposalDuration(source: ProposalSource, groupId: string): number {
  return proposalDuration(groupProposalStudents(source, groupId));
}

/** Données communes du moteur : courts et moniteurs actifs, cours, jours et amplitude. */
function sharedInput(source: ProposalSource) {
  return {
    courts: source.refs.courts.filter((c) => c.active),
    instructors: source.refs.instructors.filter((i) => i.active),
    lessons: source.lessons.map((lesson) => {
      const start = timeToMinutes(lesson.startTime);
      return {
        weekday: lesson.weekday,
        start,
        end: start + lesson.durationMinutes,
        courtId: lesson.courtId,
        instructorId: lesson.instructorId,
        groupId: lesson.groupId,
      };
    }),
    memberships: source.refs.memberships,
    weekdays: source.season.displayedDays,
    dayStart: timeToMinutes(source.season.displayStartTime),
    dayEnd: timeToMinutes(source.season.displayEndTime),
    lessonCourtsMax: source.season.lessonCourtsMax,
  };
}

/** Propositions pour le groupe, à la durée choisie. */
export function proposalsFor(
  source: ProposalSource,
  groupId: string,
  durationMinutes: number,
): ProposalResult {
  return proposeSlots({
    ...sharedInput(source),
    groupId,
    students: groupProposalStudents(source, groupId),
    durationMinutes,
  });
}

/**
 * Groupes actifs sans cours au planning habituel à sa date de référence (ceux
 * qui portent « Aucun cours » dans la liste des groupes), dans l'ordre reçu.
 */
export function groupsWithoutLesson<G extends { id: string; active: boolean }>(
  source: ProposalSource,
  groups: readonly G[],
): G[] {
  const placed = new Set(source.lessons.map((l) => l.groupId));
  return groups.filter((g) => g.active && !placed.has(g.id));
}

/**
 * « Proposer pour les groupes sans cours » (§7 bis) : une proposition par
 * groupe sans cours, du plus contraint au moins contraint ; l'ordre alphabétique
 * départage les groupes également contraints.
 */
export function proposalsForGroups(
  source: ProposalSource,
  groups: readonly { id: string; name: string; active: boolean }[],
): GlobalProposalResult {
  return proposeForGroups({
    ...sharedInput(source),
    groups: groupsWithoutLesson(source, groups).map((g) => ({
      groupId: g.id,
      name: g.name,
      students: groupProposalStudents(source, g.id),
    })),
  });
}

/** « Mercredi 14:00–15:00 ». */
export function proposalSlotLabel(proposal: Pick<Proposal, "weekday" | "start" | "end">): string {
  return `${weekdayLabel(proposal.weekday)} ${minutesToTime(proposal.start)}–${minutesToTime(proposal.end)}`;
}

const byName = (a: ProposalStudent, b: ProposalStudent) =>
  a.lastName.localeCompare(b.lastName, "fr") || a.firstName.localeCompare(b.firstName, "fr");

/** « Tous les élèves disponibles », « 2 élèves indisponibles : Léa Martin, Tom Petit ». */
export function unavailableSummary(unavailable: readonly ProposalStudent[]): string {
  if (unavailable.length === 0) return "Tous les élèves disponibles";
  const names = [...unavailable]
    .sort(byName)
    .map((s) => `${s.firstName} ${s.lastName}`)
    .join(", ");
  return unavailable.length === 1
    ? `1 élève indisponible : ${names}`
    : `${unavailable.length} élèves indisponibles : ${names}`;
}

/** Raison principale de l'absence de proposition, avec ce qu'il faut changer. */
export const NO_PROPOSAL_MESSAGES: Record<NoProposalReason, string> = {
  no_instructor:
    "Aucun créneau ne convient : aucun moniteur disponible quand les élèves peuvent venir. Complétez les disponibilités des moniteurs.",
  instructors_busy:
    "Aucun créneau ne convient : les moniteurs disponibles quand les élèves peuvent venir ont déjà un cours. Déplacez un de ces cours, ou ajoutez des disponibilités à un autre moniteur.",
  no_common_availability:
    "Aucun créneau ne convient : aucune disponibilité commune, aucun élève n'est disponible sur les jours et heures du planning.",
  no_free_court:
    "Aucun créneau ne convient : aucun court libre (courts occupés ou courts réservés aux cours atteints).",
};

/** Raison d'un groupe sans proposition, dans la section « Non placés ». */
export const UNPLACED_GROUP_MESSAGES: Record<UnplacedGroupReason, string> = {
  ...NO_PROPOSAL_MESSAGES,
  no_students: "Aucun élève dans le groupe : ajoutez ses élèves avant de placer son cours.",
};

/** Créneaux prioritaires du groupe, en mots (description de la fenêtre). */
export function priorityText(priority: StudentCategory | null): string | null {
  if (priority === "child") return "Groupe d'enfants : mercredi et samedi en priorité.";
  if (priority === "adult")
    return `Groupe d'adultes : le soir (à partir de ${hoursLabel(EVENING_START)}) en priorité.`;
  return null;
}

/** Message d'un groupe dont aucun élève n'a saisi de disponibilités. */
export const UNCONSTRAINED_MESSAGE =
  "Aucun élève du groupe n'a de disponibilités saisies : tous les créneaux leur conviennent, classés par priorité seulement.";
