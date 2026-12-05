/**
 * Composition proposée des groupes (docs/SPECS.md §7 ter).
 *
 * Fonction pure, sans accès à la base : à partir des élèves sans groupe de la
 * saison, des niveaux et de leur tranche, des moniteurs actifs et de leurs
 * plages, elle propose des groupes et dit pourquoi chaque élève restant n'est
 * pas placé. Rien n'est créé : le responsable relit et retouche la proposition.
 *
 * Algorithme (approche A de `.plan/composition-groupes/issues/03`) :
 * 1. paquets niveau × durée payée × catégorie, élèves hors tranche écartés ;
 * 2. créneaux candidats de la durée, au pas de 15 min, dans les jours et
 *    l'amplitude de la saison et dans les plages d'au moins un moniteur ;
 * 3. glouton : à chaque tour, le créneau qui réunit le plus d'élèves (plafonné
 *    à la taille visée), en servant d'abord les élèves qui ont le moins de
 *    créneaux ; à égalité, les âges les plus proches, puis le créneau
 *    prioritaire, puis le plus tôt dans la semaine ;
 * 4. les élèves sans plage (disponibles partout) ne comptent pas dans ce choix :
 *    ils rejoignent d'abord chacun un élève resté seul, puis complètent les
 *    groupes non pleins, puis forment entre eux des groupes au créneau
 *    prioritaire le plus tôt ;
 * 5. un groupe existe dès 2 élèves ;
 * 6. tri final sur des clés stables : même entrée, même sortie.
 */
import type { StudentCategory } from "@/db/schema";
import { isAvailableDuring, isStudentAvailableDuring, type WeeklySlot } from "./availability";
import { isInAgeRange } from "./groups";
import { isPreferredSlot, PROPOSAL_STEP } from "./proposals";
import { proposeCategory } from "./students";
import { isValidDate, minutesToTime, weekdayLabel } from "./time";

/**
 * Effectif à partir duquel un groupe est proposé (« Incomplet : 2 / 4 »). Le
 * club ne l'a pas précisé : valeur isolée ici, à revoir avec sa réponse.
 */
export const MIN_GROUP_SIZE = 2;

export interface CompositionStudent {
  id: string;
  firstName: string;
  lastName: string;
  levelId: string | null;
  paidMinutes: number | null;
  /** Catégorie renseignée ; vide : proposée d'après la date de naissance. */
  category: StudentCategory | null;
  birthDate: string | null;
  /** Plages hebdomadaires ; aucune plage = disponible partout (§3.5). */
  availabilities: readonly WeeklySlot[];
}

export interface CompositionLevel {
  id: string;
  label: string;
  minAge: number | null;
  maxAge: number | null;
}

export interface CompositionInput {
  /** Élèves sans groupe de la saison. */
  students: readonly CompositionStudent[];
  /** Niveaux de la saison (archivés compris), dans l'ordre du référentiel. */
  levels: readonly CompositionLevel[];
  /** Moniteurs actifs. */
  instructors: readonly { id: string; availabilities: readonly WeeklySlot[] }[];
  weekdays: readonly number[];
  /** Amplitude affichée, en minutes. */
  dayStart: number;
  dayEnd: number;
  /** Début de la saison (`AAAA-MM-JJ`) : date de calcul des âges. */
  seasonStartDate: string;
  /** Taille des groupes de la saison, par catégorie. */
  groupSizes: Readonly<Record<StudentCategory, number>>;
}

/** Créneau commun d'un groupe proposé (minutes `[start, end[`). */
export interface CompositionSlot {
  weekday: number;
  start: number;
  end: number;
}

export interface ComposedMember {
  student: CompositionStudent;
  /** Élève sans plage : « disponibilités non renseignées ». */
  noAvailabilities: boolean;
}

export interface ComposedGroup {
  /** Nom proposé : « Mini tennis · mercredi 14:00 », « Initiation adultes · mardi 19:00 ». */
  name: string;
  levelId: string;
  category: StudentCategory;
  durationMinutes: number;
  /** Tranche du niveau. */
  minAge: number | null;
  maxAge: number | null;
  /** Taille visée : réglage de la saison pour la catégorie, au moins `MIN_GROUP_SIZE`. */
  targetSize: number;
  slot: CompositionSlot;
  /** Membres, triés par nom, prénom puis identifiant. */
  members: ComposedMember[];
}

/** Raison d'un élève non placé ; la première qui s'applique, dans cet ordre. */
export type UnplacedReason =
  | "missing_level"
  | "missing_duration"
  | "missing_category"
  | "missing_birth_date"
  | "out_of_age_range"
  | "no_possible_slot"
  | "no_compatible_student"
  | "no_common_slot"
  | "last_remaining";

export const UNPLACED_REASON_LABELS: Record<UnplacedReason, string> = {
  missing_level: "Niveau non renseigné",
  missing_duration: "Durée payée non renseignée",
  missing_category: "Catégorie non renseignée",
  missing_birth_date: "Date de naissance non renseignée",
  out_of_age_range: "Âge hors de la tranche du niveau",
  no_possible_slot: "Aucun créneau possible",
  no_compatible_student: "Aucun autre élève compatible",
  no_common_slot: "Aucun créneau commun avec des élèves compatibles",
  last_remaining: "Seul élève restant",
};

export interface UnplacedStudent {
  student: CompositionStudent;
  reason: UnplacedReason;
}

export interface CompositionResult {
  /** Groupes, dans l'ordre des niveaux, Enfant avant Adulte, puis durée et créneau. */
  groups: ComposedGroup[];
  /** Élèves non placés, triés par nom, prénom puis identifiant. */
  unplaced: UnplacedStudent[];
}

/** Nom proposé d'un groupe : libellé du niveau, « adultes », puis « · jour heure ». */
export function composedGroupName(
  levelLabel: string,
  category: StudentCategory,
  slot: Pick<CompositionSlot, "weekday" | "start">,
): string {
  const audience = category === "adult" ? `${levelLabel} adultes` : levelLabel;
  return `${audience} · ${weekdayLabel(slot.weekday).toLowerCase()} ${minutesToTime(slot.start)}`;
}

/** Ordre stable des élèves : nom, prénom, identifiant. */
function compareStudents(a: CompositionStudent, b: CompositionStudent): number {
  return (
    a.lastName.localeCompare(b.lastName, "fr") ||
    a.firstName.localeCompare(b.firstName, "fr") ||
    (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  );
}

/** Élève retenu dans un paquet. */
interface Candidate {
  student: CompositionStudent;
  /** Rang dans l'ordre stable des élèves. */
  rank: number;
  /** Jour de naissance (jours depuis 1970), pour comparer les âges ; `null` sans date. */
  birthDay: number | null;
  /** Disponibilité sur chaque créneau candidat ; `null` : élève sans plage. */
  available: Uint8Array | null;
  /** Nombre de créneaux candidats possibles. */
  options: number;
}

interface Packet {
  level: CompositionLevel;
  levelIndex: number;
  category: StudentCategory;
  duration: number;
  members: Candidate[];
}

interface Draft {
  slotIndex: number;
  members: Candidate[];
}

const DAY_MS = 86_400_000;

function birthDayOf(birthDate: string | null): number | null {
  return birthDate && isValidDate(birthDate) ? Math.round(Date.parse(birthDate) / DAY_MS) : null;
}

/**
 * Écart d'âge d'un ensemble d'élèves, en jours. Les dates de naissance
 * inconnues sont ignorées : un élève sans date n'agrandit pas l'écart.
 */
function ageSpread(candidates: readonly Candidate[]): number {
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;
  for (const { birthDay } of candidates) {
    if (birthDay === null) continue;
    min = Math.min(min, birthDay);
    max = Math.max(max, birthDay);
  }
  return max > min ? max - min : 0;
}

/** Ordre des élèves à servir : les plus contraints, puis par âge (inconnu en dernier), puis ordre stable. */
function compareConstraint(a: Candidate, b: Candidate): number {
  return (
    a.options - b.options ||
    (a.birthDay ?? Number.POSITIVE_INFINITY) - (b.birthDay ?? Number.POSITIVE_INFINITY) ||
    a.rank - b.rank
  );
}

/** Comparaison lexicographique de deux suites croissantes de contraintes. */
function compareVectors(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const diff = (a[i] as number) - (b[i] as number);
    if (diff !== 0) return diff;
  }
  return a.length - b.length;
}

/**
 * Meilleur groupe possible sur un créneau, sans en matérialiser les membres :
 * les `fixed` premiers élèves de la liste (plus contraints que le seuil), puis,
 * parmi ceux à égalité de contrainte au seuil, `unknownCount` élèves sans date
 * de naissance à partir de `unknownStart`, et `size` élèves consécutifs à date
 * connue à partir de `windowStart` (âges les plus resserrés).
 */
interface Choice {
  slotIndex: number;
  count: number;
  fixed: number;
  unknownStart: number;
  unknownCount: number;
  windowStart: number;
  size: number;
  constraints: number[];
  spread: number;
  preferred: boolean;
}

/** Ordre de choix d'un groupe : effectif, élèves contraints, âges, priorité, jour et heure. */
function compareChoices(a: Choice, b: Choice): number {
  return (
    b.count - a.count ||
    compareVectors(a.constraints, b.constraints) ||
    a.spread - b.spread ||
    Number(b.preferred) - Number(a.preferred) ||
    a.slotIndex - b.slotIndex
  );
}

/**
 * Évalue un créneau à partir de ses élèves encore libres, triés par
 * `compareConstraint` : les plus contraints d'abord ; parmi ceux à égalité de
 * contrainte au seuil (triés par date de naissance, inconnues en dernier),
 * d'abord les élèves sans date, qui n'agrandissent pas l'écart, puis la fenêtre
 * contiguë de dates connues la plus resserrée. Linéaire en la longueur de la liste.
 */
function evaluateSlot(
  list: readonly Candidate[],
  slotIndex: number,
  target: number,
  preferred: boolean,
): Choice | null {
  if (list.length < MIN_GROUP_SIZE) return null;
  if (list.length <= target) {
    return {
      slotIndex,
      count: list.length,
      fixed: list.length,
      unknownStart: list.length,
      unknownCount: 0,
      windowStart: list.length,
      size: 0,
      constraints: list.map((c) => c.options),
      spread: ageSpread(list),
      preferred,
    };
  }
  const cutoff = (list[target - 1] as Candidate).options;
  let fixed = 0;
  let fixedMin = Number.POSITIVE_INFINITY;
  let fixedMax = Number.NEGATIVE_INFINITY;
  while ((list[fixed] as Candidate).options < cutoff) {
    const day = (list[fixed] as Candidate).birthDay;
    if (day !== null) {
      fixedMin = Math.min(fixedMin, day);
      fixedMax = Math.max(fixedMax, day);
    }
    fixed++;
  }
  // Au seuil : dates connues de `fixed` à `knownEnd`, puis inconnues jusqu'à `tierEnd`.
  let knownEnd = fixed;
  while (
    knownEnd < list.length &&
    (list[knownEnd] as Candidate).options === cutoff &&
    (list[knownEnd] as Candidate).birthDay !== null
  ) {
    knownEnd++;
  }
  let tierEnd = knownEnd;
  while (tierEnd < list.length && (list[tierEnd] as Candidate).options === cutoff) tierEnd++;
  const place = target - fixed;
  const unknownCount = Math.min(tierEnd - knownEnd, place);
  const size = place - unknownCount;
  let windowStart = fixed;
  let spread = fixedMax > fixedMin ? fixedMax - fixedMin : 0;
  if (size > 0) {
    spread = Number.POSITIVE_INFINITY;
    for (let i = fixed; i + size <= knownEnd; i++) {
      const min = Math.min(fixedMin, (list[i] as Candidate).birthDay as number);
      const max = Math.max(fixedMax, (list[i + size - 1] as Candidate).birthDay as number);
      if (max - min < spread) {
        spread = max - min;
        windowStart = i;
      }
    }
  }
  const constraints = list.slice(0, fixed).map((c) => c.options);
  for (let i = 0; i < place; i++) constraints.push(cutoff);
  return {
    slotIndex,
    count: target,
    fixed,
    unknownStart: knownEnd,
    unknownCount,
    windowStart,
    size,
    constraints,
    spread,
    preferred,
  };
}

function membersOf(list: readonly Candidate[], choice: Choice): Candidate[] {
  return [
    ...list.slice(0, choice.fixed),
    ...list.slice(choice.windowStart, choice.windowStart + choice.size),
    ...list.slice(choice.unknownStart, choice.unknownStart + choice.unknownCount),
  ];
}

/**
 * Créneaux candidats d'une durée : jours, amplitude, pas de 15 min, un moniteur
 * disponible. Reprend l'énumération jour × début de `proposeSlots` : copie
 * gardée pour ne pas toucher `proposals.ts` pendant L29, à factoriser après sa
 * fusion.
 */
function candidateSlots(input: CompositionInput, duration: number): CompositionSlot[] {
  const slots: CompositionSlot[] = [];
  const first = Math.ceil(input.dayStart / PROPOSAL_STEP) * PROPOSAL_STEP;
  for (const weekday of [...new Set(input.weekdays)].sort((a, b) => a - b)) {
    for (let start = first; start + duration <= input.dayEnd; start += PROPOSAL_STEP) {
      const end = start + duration;
      if (input.instructors.some((i) => isAvailableDuring(i.availabilities, weekday, start, end))) {
        slots.push({ weekday, start, end });
      }
    }
  }
  return slots;
}

/** Écart de date de naissance entre deux élèves ; une date inconnue n'agrandit pas l'écart. */
function distance(a: Candidate, b: Candidate): number {
  if (a.birthDay === null || b.birthDay === null) return 0;
  return Math.abs(a.birthDay - b.birthDay);
}

/** Élève de `pool` le plus proche en âge de `of` (à égalité, le premier). */
function nearest(of: Candidate, pool: readonly Candidate[]): Candidate {
  let best = pool[0] as Candidate;
  for (const c of pool) if (distance(of, c) < distance(of, best)) best = c;
  return best;
}

interface Leftover {
  candidate: Candidate;
  reason: UnplacedReason;
}

/** Glouton d'un paquet : groupes formés et élèves restants, avec leur raison (4 à 6). */
function composePacket(
  packet: Packet,
  slots: readonly CompositionSlot[],
  target: number,
): { drafts: Draft[]; leftovers: Leftover[] } {
  const preferred = slots.map((s) => isPreferredSlot(packet.category, s.weekday, s.start));
  const constrained = packet.members.filter((c) => c.available !== null).sort(compareConstraint);
  let free = packet.members.filter((c) => c.available === null);
  const hadFree = free.length > 0;

  // Élèves libres de chaque créneau, dans l'ordre de service ; tenus à jour.
  const lists: Candidate[][] = slots.map(() => []);
  for (const c of constrained) {
    c.available?.forEach((v, k) => {
      if (v === 1) (lists[k] as Candidate[]).push(c);
    });
  }
  const initialCounts = lists.map((list) => list.length);
  const choices = lists.map((list, k) => evaluateSlot(list, k, target, preferred[k] as boolean));
  const placed = new Set<Candidate>();
  const drafts: Draft[] = [];

  // 1. Élèves avec plages : créneau le plus dense d'abord. Seuls les créneaux
  // des élèves placés sont réévalués.
  for (;;) {
    let best: Choice | null = null;
    for (const choice of choices) {
      if (choice && (!best || compareChoices(choice, best) < 0)) best = choice;
    }
    if (!best) break;
    const members = membersOf(lists[best.slotIndex] as Candidate[], best);
    drafts.push({ slotIndex: best.slotIndex, members });
    const touched = new Set<number>();
    for (const m of members) {
      placed.add(m);
      m.available?.forEach((v, k) => {
        if (v === 1) touched.add(k);
      });
    }
    for (const k of touched) {
      const list = (lists[k] as Candidate[]).filter((c) => !placed.has(c));
      lists[k] = list;
      choices[k] = evaluateSlot(list, k, target, preferred[k] as boolean);
    }
  }

  // 2. Élèves sans plage : un pour chaque élève resté seul (le plus contraint
  // d'abord), sur son créneau prioritaire le plus tôt.
  const alone = constrained.filter((c) => !placed.has(c));
  const leftovers: Candidate[] = [];
  for (const c of alone) {
    if (free.length === 0) {
      leftovers.push(c);
      continue;
    }
    let slotIndex = -1;
    c.available?.forEach((v, k) => {
      if (v === 1 && (slotIndex === -1 || (preferred[k] && !preferred[slotIndex]))) slotIndex = k;
    });
    const mate = nearest(c, free);
    free = free.filter((f) => f !== mate);
    drafts.push({ slotIndex, members: [c, mate] });
  }

  // 3. Puis ils complètent les groupes les moins remplis, à l'âge le plus proche.
  while (free.length > 0) {
    let draft: Draft | null = null;
    for (const d of drafts) {
      if (d.members.length < target && (!draft || d.members.length < draft.members.length)) {
        draft = d;
      }
    }
    if (!draft) break;
    let pick = free[0] as Candidate;
    let pickSpread = ageSpread([...draft.members, pick]);
    for (const c of free) {
      const spread = ageSpread([...draft.members, c]);
      if (spread < pickSpread) {
        pick = c;
        pickSpread = spread;
      }
    }
    draft.members.push(pick);
    free = free.filter((c) => c !== pick);
  }

  // 4. Enfin, entre eux, par âge, au créneau prioritaire le plus tôt.
  if (free.length >= MIN_GROUP_SIZE) {
    const firstPreferred = preferred.indexOf(true);
    const slotIndex = firstPreferred === -1 ? 0 : firstPreferred;
    const byAge = [...free].sort(compareConstraint);
    for (let i = 0; i < byAge.length; i += target) {
      const members = byAge.slice(i, i + target);
      if (members.length >= MIN_GROUP_SIZE) drafts.push({ slotIndex, members });
      else leftovers.push(...members);
    }
  } else {
    leftovers.push(...free);
  }

  // Raisons : seul de son paquet ; sans créneau partagé avec un autre élève du
  // paquet ; sinon, resté seul une fois les groupes formés.
  const reasonOf = (c: Candidate): UnplacedReason => {
    if (packet.members.length === 1) return "no_compatible_student";
    if (c.available === null || hadFree) return "last_remaining";
    const shares = initialCounts.some((count, k) => count >= 2 && c.available?.[k] === 1);
    return shares ? "last_remaining" : "no_common_slot";
  };
  return {
    drafts,
    leftovers: leftovers.map((candidate) => ({ candidate, reason: reasonOf(candidate) })),
  };
}

/** Groupes proposés pour les élèves sans groupe, et raison de chaque élève non placé. */
export function composeGroups(input: CompositionInput): CompositionResult {
  const students = [...input.students].sort(compareStudents);
  const levels = new Map(input.levels.map((level, index) => [level.id, { level, index }]));
  const slotsByDuration = new Map<number, CompositionSlot[]>();
  const slotsOf = (duration: number) => {
    let slots = slotsByDuration.get(duration);
    if (!slots) {
      slots = candidateSlots(input, duration);
      slotsByDuration.set(duration, slots);
    }
    return slots;
  };

  const unplaced: UnplacedStudent[] = [];
  const packets = new Map<string, Packet>();
  for (const [rank, student] of students.entries()) {
    const found = student.levelId === null ? undefined : levels.get(student.levelId);
    const category = student.category ?? proposeCategory(student.birthDate, input.seasonStartDate);
    const birthDay = birthDayOf(student.birthDate);
    const duration = student.paidMinutes;
    const ranged = found && (found.level.minAge !== null || found.level.maxAge !== null);
    let reason: UnplacedReason | null = null;
    if (!found) reason = "missing_level";
    else if (duration === null) reason = "missing_duration";
    else if (!category) reason = "missing_category";
    else if (ranged && birthDay === null) reason = "missing_birth_date";
    else if (!isInAgeRange(found.level, student.birthDate, input.seasonStartDate)) {
      reason = "out_of_age_range";
    }
    if (reason !== null) {
      unplaced.push({ student, reason });
      continue;
    }
    if (!found || duration === null || !category) {
      throw new Error("Composition : élève retenu sans niveau, durée ou catégorie");
    }
    const slots = slotsOf(duration);
    let available: Uint8Array | null = null;
    let options = slots.length;
    if (student.availabilities.length > 0) {
      const flags = new Uint8Array(slots.length);
      slots.forEach((slot, k) => {
        if (isStudentAvailableDuring(student.availabilities, slot.weekday, slot.start, slot.end)) {
          flags[k] = 1;
        }
      });
      available = flags;
      options = flags.reduce((sum, v) => sum + v, 0);
    }
    if (options === 0) {
      unplaced.push({ student, reason: "no_possible_slot" });
      continue;
    }
    const key = `${found.level.id}|${category}|${duration}`;
    const packet = packets.get(key) ?? {
      level: found.level,
      levelIndex: found.index,
      category,
      duration,
      members: [],
    };
    packet.members.push({ student, rank, birthDay, available, options });
    packets.set(key, packet);
  }

  const groups: (ComposedGroup & { levelIndex: number; firstRank: number })[] = [];
  for (const packet of packets.values()) {
    const slots = slotsOf(packet.duration);
    // Une taille visée de 1 (permise par la saison) donnerait des groupes d'un
    // élève : le moteur vise au moins `MIN_GROUP_SIZE`.
    const target = Math.max(input.groupSizes[packet.category], MIN_GROUP_SIZE);
    const { drafts, leftovers } = composePacket(packet, slots, target);
    for (const draft of drafts) {
      const slot = slots[draft.slotIndex] as CompositionSlot;
      const members = [...draft.members].sort((a, b) => a.rank - b.rank);
      groups.push({
        name: composedGroupName(packet.level.label, packet.category, slot),
        levelId: packet.level.id,
        category: packet.category,
        durationMinutes: packet.duration,
        minAge: packet.level.minAge,
        maxAge: packet.level.maxAge,
        targetSize: target,
        slot: { ...slot },
        members: members.map((c) => ({
          student: c.student,
          noAvailabilities: c.available === null,
        })),
        levelIndex: packet.levelIndex,
        firstRank: (members[0] as Candidate).rank,
      });
    }
    for (const { candidate, reason } of leftovers) {
      unplaced.push({ student: candidate.student, reason });
    }
  }

  const categoryOrder: Record<StudentCategory, number> = { child: 0, adult: 1 };
  groups.sort(
    (a, b) =>
      a.levelIndex - b.levelIndex ||
      categoryOrder[a.category] - categoryOrder[b.category] ||
      a.durationMinutes - b.durationMinutes ||
      a.slot.weekday - b.slot.weekday ||
      a.slot.start - b.slot.start ||
      a.firstRank - b.firstRank,
  );
  unplaced.sort((a, b) => compareStudents(a.student, b.student));
  return {
    groups: groups.map(({ levelIndex: _level, firstRank: _rank, ...group }) => group),
    unplaced,
  };
}
