/**
 * Propositions pour les groupes sans cours : mode global du moteur de
 * propositions (docs/SPECS.md §7 bis, lot L29).
 *
 * Fonction pure, sans accès à la base. Les groupes sont traités du plus
 * contraint (le moins de créneaux possibles) au moins contraint ; chacun reçoit
 * la meilleure proposition du moteur pour un groupe (`proposeSlots`), qui
 * occupe ensuite son court et son moniteur pour les groupes suivants. Rien
 * n'est créé : le responsable accepte ou écarte chaque proposition.
 */
import {
  type NoProposalReason,
  type Proposal,
  type ProposalInput,
  type ProposalLesson,
  type ProposalStudent,
  proposalDuration,
  rankSlots,
} from "./proposals";

export interface GlobalProposalGroup {
  groupId: string;
  /** Départage, par ordre alphabétique, des groupes également contraints. */
  name: string;
  students: readonly ProposalStudent[];
}

/** Données communes à tous les groupes, plus les groupes à placer (dans un ordre quelconque). */
export interface GlobalProposalInput
  extends Omit<ProposalInput, "groupId" | "students" | "durationMinutes"> {
  groups: readonly GlobalProposalGroup[];
}

/** Proposition retenue pour un groupe, à la durée payée majoritaire de ses élèves. */
export interface GroupProposal {
  groupId: string;
  proposal: Proposal;
}

/** Raison pour laquelle un groupe n'a pas de proposition. */
export type UnplacedGroupReason = NoProposalReason | "no_students";

export interface UnplacedGroup {
  groupId: string;
  reason: UnplacedGroupReason;
}

/** Élève qui ne pourrait pas venir au créneau proposé à son groupe. */
export interface UnplacedStudent {
  groupId: string;
  student: ProposalStudent;
}

export interface GlobalProposalResult {
  /** Une proposition par groupe placé, dans l'ordre de traitement (plus contraint d'abord). */
  placed: GroupProposal[];
  /**
   * Groupes sans proposition, avec leur raison : les groupes sans élève d'abord
   * (par nom), puis les autres dans l'ordre de traitement.
   */
  unplacedGroups: UnplacedGroup[];
  /** Élèves indisponibles sur la proposition de leur groupe. */
  unplacedStudents: UnplacedStudent[];
}

const byName = (a: GlobalProposalGroup, b: GlobalProposalGroup) =>
  a.name.localeCompare(b.name, "fr") || a.groupId.localeCompare(b.groupId);

/**
 * Une proposition par groupe, du plus contraint au moins contraint, chaque
 * proposition retenue occupant son court, son moniteur et ses élèves pour les
 * suivants. Un groupe sans élève n'est pas placé (« no_students »).
 */
export function proposeForGroups(input: GlobalProposalInput): GlobalProposalResult {
  const { groups, ...shared } = input;
  const placed: GroupProposal[] = [];
  const unplacedGroups: UnplacedGroup[] = [];
  const unplacedStudents: UnplacedStudent[] = [];

  const inputFor = (
    group: GlobalProposalGroup,
    lessons: readonly ProposalLesson[],
  ): ProposalInput => ({
    ...shared,
    groupId: group.groupId,
    students: group.students,
    durationMinutes: proposalDuration(group.students),
    lessons,
  });

  // Contrainte : nombre de créneaux possibles sur le planning de départ ; à
  // égalité, l'ordre alphabétique en français (« Élite » avant « Zumba »).
  const ranked: { group: GlobalProposalGroup; possible: number }[] = [];
  for (const group of [...groups].sort(byName)) {
    if (group.students.length === 0) {
      unplacedGroups.push({ groupId: group.groupId, reason: "no_students" });
      continue;
    }
    ranked.push({ group, possible: rankSlots(inputFor(group, shared.lessons)).proposals.length });
  }
  // Tri stable : à contrainte égale, l'ordre alphabétique reste.
  ranked.sort((a, b) => a.possible - b.possible);

  const lessons: ProposalLesson[] = [...shared.lessons];
  for (const { group } of ranked) {
    const result = rankSlots(inputFor(group, lessons));
    const best = result.proposals[0];
    if (!best) {
      unplacedGroups.push({
        groupId: group.groupId,
        reason: result.reason ?? "no_common_availability",
      });
      continue;
    }
    placed.push({ groupId: group.groupId, proposal: best });
    for (const student of best.unavailable) {
      unplacedStudents.push({ groupId: group.groupId, student });
    }
    // Réservation : le court, le moniteur et les élèves du groupe sont pris.
    lessons.push({
      weekday: best.weekday,
      start: best.start,
      end: best.end,
      courtId: best.courtId,
      instructorId: best.instructorId,
      groupId: group.groupId,
    });
  }
  return { placed, unplacedGroups, unplacedStudents };
}
