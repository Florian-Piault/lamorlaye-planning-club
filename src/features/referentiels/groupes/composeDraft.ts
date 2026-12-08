/**
 * Proposition retouchée dans la fenêtre « Composer les groupes » (docs/SPECS.md
 * §8) : état en mémoire tiré du moteur de composition (§7 ter), retouches
 * (déplacer un élève, cocher, renommer), libellés et groupes à créer. Le moteur
 * n'est pas relancé pendant les retouches.
 */
import type { ComposedGroupInput } from "@/db/repositories/composition";
import type { StudentCategory } from "@/db/schema";
import {
  type CompositionInput,
  type CompositionResult,
  type CompositionSlot,
  UNPLACED_REASON_LABELS,
  type UnplacedReason,
} from "@/domain/composition";
import { ageOn, describeAgeRange } from "@/domain/groups";
import { formatDuration, minutesToTime, weekdayLabel } from "@/domain/time";

/** Cible « Non placé » de « Déplacer vers… ». */
export const NOT_PLACED = "non-place";

/** Raison d'un élève non placé : celle du moteur, ou « Retiré à la main ». */
export type DraftReason = UnplacedReason | "manual";

export const DRAFT_REASON_LABELS: Record<DraftReason, string> = {
  ...UNPLACED_REASON_LABELS,
  manual: "Retiré à la main",
};

/** Élève de la proposition, tel qu'il s'affiche. */
export interface DraftStudent {
  id: string;
  /** « Léa Martin ». */
  name: string;
  /** Âge au début de la saison ; `null` sans date de naissance. */
  age: number | null;
  /** Sans plage : « disponibilités non renseignées ». */
  noAvailabilities: boolean;
}

export interface DraftGroup {
  /** Identifiant de la carte (stable pendant les retouches). */
  key: string;
  name: string;
  levelId: string;
  levelLabel: string;
  category: StudentCategory;
  durationMinutes: number;
  minAge: number | null;
  maxAge: number | null;
  targetSize: number;
  slot: CompositionSlot;
  /** Identifiants des membres, dans l'ordre affiché. */
  members: string[];
  /** Case « créer ». */
  kept: boolean;
}

export interface DraftUnplaced {
  studentId: string;
  reason: DraftReason;
}

export interface CompositionDraft {
  groups: DraftGroup[];
  unplaced: DraftUnplaced[];
}

export interface ProposalView {
  draft: CompositionDraft;
  students: ReadonlyMap<string, DraftStudent>;
  /** Noms des groupes de la saison, qu'un groupe à créer ne peut reprendre. */
  existingNames: readonly string[];
}

/**
 * Noms distincts : un nom déjà pris (autre groupe proposé, ou groupe existant
 * de la saison) reçoit « (2) », « (3) »… dans l'ordre des groupes.
 */
export function distinctNames(names: readonly string[], taken: readonly string[]): string[] {
  const used = new Set(taken.map(nameKey));
  return names.map((name) => {
    let candidate = name;
    for (let n = 2; used.has(nameKey(candidate)); n++) candidate = `${name} (${n})`;
    used.add(nameKey(candidate));
    return candidate;
  });
}

const nameKey = (name: string) => name.trim().toLocaleLowerCase("fr");

/**
 * Proposition initiale, d'après la sortie du moteur. `existingNames` : noms des
 * groupes de la saison, que les noms proposés évitent.
 */
export function draftFromResult(
  result: CompositionResult,
  input: Pick<CompositionInput, "levels" | "seasonStartDate">,
  existingNames: readonly string[] = [],
): ProposalView {
  const labels = new Map(input.levels.map((l) => [l.id, l.label]));
  const students = new Map<string, DraftStudent>();
  const remember = (
    student: CompositionResult["unplaced"][number]["student"],
    noAvailabilities: boolean,
  ) =>
    students.set(student.id, {
      id: student.id,
      name: `${student.firstName} ${student.lastName}`,
      age: student.birthDate ? ageOn(student.birthDate, input.seasonStartDate) : null,
      noAvailabilities,
    });
  const names = distinctNames(
    result.groups.map((g) => g.name),
    existingNames,
  );
  const groups = result.groups.map((g, index) => {
    for (const m of g.members) remember(m.student, m.noAvailabilities);
    return {
      key: `g${index + 1}`,
      name: names[index] ?? g.name,
      levelId: g.levelId,
      levelLabel: labels.get(g.levelId) ?? "",
      category: g.category,
      durationMinutes: g.durationMinutes,
      minAge: g.minAge,
      maxAge: g.maxAge,
      targetSize: g.targetSize,
      slot: g.slot,
      members: g.members.map((m) => m.student.id),
      kept: true,
    };
  });
  const unplaced = result.unplaced.map((u) => {
    remember(u.student, u.student.availabilities.length === 0);
    return { studentId: u.student.id, reason: u.reason };
  });
  return { draft: { groups, unplaced }, students, existingNames };
}

/**
 * Déplace un élève vers un groupe (sa clé) ou vers les non-placés
 * (`NOT_PLACED`, raison « Retiré à la main ») ; il arrive en fin de liste.
 */
export function moveStudent(
  draft: CompositionDraft,
  studentId: string,
  to: string,
): CompositionDraft {
  const groups = draft.groups.map((g) => {
    const members = g.members.filter((id) => id !== studentId);
    if (g.key === to) members.push(studentId);
    return members.length === g.members.length && g.key !== to ? g : { ...g, members };
  });
  const unplaced = draft.unplaced.filter((u) => u.studentId !== studentId);
  if (to === NOT_PLACED) unplaced.push({ studentId, reason: "manual" });
  return { groups, unplaced };
}

/** Coche ou décoche la case « créer » d'un groupe. */
export function toggleGroup(draft: CompositionDraft, key: string): CompositionDraft {
  return {
    ...draft,
    groups: draft.groups.map((g) => (g.key === key ? { ...g, kept: !g.kept } : g)),
  };
}

export function renameGroup(draft: CompositionDraft, key: string, name: string): CompositionDraft {
  return {
    ...draft,
    groups: draft.groups.map((g) => (g.key === key ? { ...g, name } : g)),
  };
}

/** Groupes que « Créer N groupes » crée : cochés et non vides. */
export function groupsToCreate(draft: CompositionDraft): DraftGroup[] {
  return draft.groups.filter((g) => g.kept && g.members.length > 0);
}

const plural = (n: number, singular: string, pluralForm = `${singular}s`) =>
  `${n} ${n > 1 ? pluralForm : singular}`;

/** « Créer 2 groupes », « Créer 1 groupe ». */
export function createLabel(draft: CompositionDraft): string {
  return `Créer ${plural(groupsToCreate(draft).length, "groupe")}`;
}

/**
 * Description de la fenêtre : « 5 groupes proposés pour 19 élèves sans groupe ·
 * 2 non placés », d'après les groupes à créer et la section des non-placés.
 */
export function describeProposal(draft: CompositionDraft): string {
  const kept = groupsToCreate(draft);
  const placed = kept.reduce((n, g) => n + g.members.length, 0);
  const unplaced = draft.unplaced.length;
  const left = draft.groups.filter((g) => !g.kept).reduce((n, g) => n + g.members.length, 0);
  const parts = [
    kept.length === 0
      ? "Aucun groupe proposé"
      : `${plural(kept.length, "groupe proposé", "groupes proposés")} pour ${plural(placed, "élève")} sans groupe`,
  ];
  if (left > 0) parts.push(plural(left, "élève non retenu", "élèves non retenus"));
  if (unplaced > 0) parts.push(plural(unplaced, "non placé", "non placés"));
  return parts.join(" · ");
}

/** Encart de l'onglet Groupes : « 9 élèves sans groupe », « 1 élève sans groupe ». */
export function describeWithoutGroup(count: number): string {
  return `${plural(count, "élève")} sans groupe`;
}

/** Toast après la création : « 5 groupes créés », « 1 groupe créé ». */
export function createdMessage(count: number): string {
  return plural(count, "groupe créé", "groupes créés");
}

export type SizeState = "full" | "incomplete" | "over";

/** Nombre d'élèves de la carte : « 4 / 4 », « Incomplet : 3 / 4 », « 5 / 4 · trop plein ». */
export function describeSize(group: Pick<DraftGroup, "members" | "targetSize">): {
  state: SizeState;
  text: string;
} {
  const n = group.members.length;
  const ratio = `${n} / ${group.targetSize}`;
  if (n > group.targetSize) return { state: "over", text: `${ratio} · trop plein` };
  if (n < group.targetSize) return { state: "incomplete", text: `Incomplet : ${ratio}` };
  return { state: "full", text: ratio };
}

/** « Mini tennis · 6–8 ans · 1h · créneau commun mercredi 14:00–15:00 ». */
export function describeGroupLine(group: DraftGroup): string {
  const { weekday, start, end } = group.slot;
  const slot = `${weekdayLabel(weekday).toLowerCase()} ${minutesToTime(start)}–${minutesToTime(end)}`;
  return [
    group.levelLabel,
    describeAgeRange(group.minAge, group.maxAge),
    durationLabel(group.durationMinutes),
    `créneau commun ${slot}`,
  ].join(" · ");
}

/** Durée payée au format du glossaire (« 1h », « 1h30 »). */
function durationLabel(minutes: number): string {
  if (minutes === 60) return "1h";
  if (minutes === 90) return "1h30";
  return formatDuration(minutes);
}

/**
 * Noms à corriger avant la création, par clé de groupe : vide, porté par un
 * autre groupe à créer, ou par un groupe de la saison (`existingNames`).
 */
export function nameErrors(
  draft: CompositionDraft,
  existingNames: readonly string[] = [],
): Map<string, string> {
  const kept = groupsToCreate(draft);
  const taken = new Set(existingNames.map(nameKey));
  const counts = new Map<string, number>();
  for (const g of kept) counts.set(nameKey(g.name), (counts.get(nameKey(g.name)) ?? 0) + 1);
  const errors = new Map<string, string>();
  for (const g of kept) {
    if (g.name.trim() === "") errors.set(g.key, "Le nom du groupe est obligatoire.");
    else if (taken.has(nameKey(g.name)))
      errors.set(
        g.key,
        `Un groupe de la saison s'appelle déjà « ${g.name.trim()} » : renommez celui-ci.`,
      );
    else if ((counts.get(nameKey(g.name)) ?? 0) > 1)
      errors.set(g.key, `Deux groupes portent le nom « ${g.name.trim()} » : renommez l'un d'eux.`);
  }
  return errors;
}

/** Groupes à écrire : niveau, membres, maximum égal à la taille visée, tranche du niveau. */
export function composedGroupInputs(draft: CompositionDraft): ComposedGroupInput[] {
  return groupsToCreate(draft).map((g) => ({
    name: g.name.trim(),
    levelId: g.levelId,
    minAge: g.minAge,
    maxAge: g.maxAge,
    maxSize: g.targetSize,
    studentIds: g.members,
  }));
}

/** Choix de « Déplacer vers… » pour un élève placé dans `current` (clé, ou `NOT_PLACED`). */
export function moveTargets(
  draft: CompositionDraft,
  current: string,
): { value: string; label: string }[] {
  const targets = draft.groups
    .filter((g) => g.key !== current)
    .map((g) => ({
      value: g.key,
      label: `${g.name.trim() || "Groupe sans nom"} (${g.members.length} / ${g.targetSize})`,
    }));
  return current === NOT_PLACED ? targets : [...targets, { value: NOT_PLACED, label: "Non placé" }];
}
