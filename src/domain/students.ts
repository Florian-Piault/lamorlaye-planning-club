/**
 * Règles de la fiche élève communes à la saisie, à l'import et aux listes
 * (docs/SPECS.md §3.5 ; spec UX v1.1 « Saisie en volume ») :
 *
 * - téléphone : au moins un des deux, celui de l'élève **ou** celui du
 *   responsable légal ; les listes affichent celui de l'élève, sinon celui du
 *   responsable suivi de « (resp.) » ;
 * - niveau proposé depuis le premier groupe coché, sinon d'après l'âge et la
 *   tranche des niveaux (L33), tant que l'utilisatrice ne l'a pas choisi (même
 *   modèle que les initiales suggérées) ;
 * - « Créer « Léa Martin » » depuis la recherche de la fiche groupe : prénom
 *   et nom découpés dans le texte saisi ;
 * - catégorie et durée payée (v1.3) : facultatives ; la catégorie est
 *   proposée d'après la date de naissance (moins de 18 ans au début de la
 *   saison : Enfant), tant qu'elle n'a pas été choisie.
 */
import type { PaidDuration, StudentCategory } from "@/db/schema";
import { isInAgeRange, isMinor } from "./groups";
import { isValidDate } from "./time";

/** Libellés de la catégorie (glossaire §2). */
export const CATEGORY_LABELS: Record<StudentCategory, string> = {
  child: "Enfant",
  adult: "Adulte",
};

/** Libellés de la durée payée (glossaire §2). */
export const PAID_DURATION_LABELS: Record<PaidDuration, string> = { 60: "1h", 90: "1h30" };

/**
 * Catégorie proposée d'après la date de naissance : Enfant si l'élève a
 * moins de 18 ans au début de la saison (même calcul que l'alerte d'âge),
 * Adulte sinon ; `null` sans date valide.
 */
export function proposeCategory(
  birthDate: string | null | undefined,
  seasonStartDate: string,
): StudentCategory | null {
  if (!birthDate || !isValidDate(birthDate)) return null;
  return isMinor(birthDate, seasonStartDate) ? "child" : "adult";
}

/** Valeurs des filtres « Catégorie » et « Durée payée » de la liste des élèves. */
export type CategoryFilter = "" | StudentCategory | "none";
export type PaidDurationFilter = "" | `${PaidDuration}` | "none";

/** Valeur du filtre « Groupe » pour les élèves inscrits dans aucun groupe (L26). */
export const NO_GROUP = "sans-groupe";

/**
 * L'élève passe-t-il les filtres de la liste (hors recherche), combinés :
 * « Disponibilités non renseignées », « Groupe » (`NO_GROUP` : « Sans
 * groupe »), « Catégorie » et « Durée payée » ? Pour ces deux derniers, `""` :
 * tous ; `"none"` : non renseignée.
 */
export function matchesStudentFilters(
  student: {
    category: StudentCategory | null;
    paidMinutes: number | null;
    hasAvailabilities: boolean;
    groups: readonly { id: string }[];
  },
  filters: {
    category: CategoryFilter;
    paidMinutes: PaidDurationFilter;
    /** Groupe choisi ("" : tous ; `NO_GROUP` : inscrit dans aucun groupe). */
    groupId: string;
    /** « Disponibilités non renseignées » coché. */
    missingOnly: boolean;
  },
): boolean {
  if (filters.missingOnly && student.hasAvailabilities) return false;
  if (filters.groupId === NO_GROUP) {
    if (student.groups.length > 0) return false;
  } else if (filters.groupId !== "" && !student.groups.some((g) => g.id === filters.groupId)) {
    return false;
  }
  const category =
    filters.category === "" ||
    (filters.category === "none"
      ? student.category === null
      : student.category === filters.category);
  const paid =
    filters.paidMinutes === "" ||
    (filters.paidMinutes === "none"
      ? student.paidMinutes === null
      : student.paidMinutes === Number(filters.paidMinutes));
  return category && paid;
}

/**
 * Données nécessaires à la composition des groupes qui manquent à l'élève
 * (`.plan/eleves-incomplets/spec.md`), dans l'ordre de la bulle d'aide de la
 * liste : date de naissance (l'âge en découle), durée payée, niveau,
 * disponibilités. Vide pour une fiche complète. Rien n'est bloquant.
 */
export function missingRequiredFields(student: {
  birthDate: string | null;
  paidMinutes: number | null;
  levelId: string | null;
  hasAvailabilities: boolean;
}): string[] {
  const missing: string[] = [];
  if (!student.birthDate || !isValidDate(student.birthDate)) missing.push("date de naissance");
  if (student.paidMinutes === null) missing.push("durée payée");
  if (student.levelId === null) missing.push("niveau");
  if (!student.hasAvailabilities) missing.push("disponibilités");
  return missing;
}

/** Bulle d'aide d'une ligne d'élève incomplet : « À compléter : niveau, disponibilités ». */
export const missingFieldsText = (missing: readonly string[]): string =>
  `À compléter : ${missing.join(", ")}`;

/** Message de la règle du téléphone (fiche et import). */
export const MISSING_PHONE_MESSAGE =
  "Renseignez le téléphone de l'élève ou celui du responsable légal.";

export interface StudentPhones {
  phone: string | null | undefined;
  guardianPhone: string | null | undefined;
}

const filled = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim() !== "";

/** L'élève peut-il être joint : téléphone de l'élève ou du responsable légal ? */
export function hasContactPhone(student: StudentPhones): boolean {
  return filled(student.phone) || filled(student.guardianPhone);
}

/** Numéro à appeler : celui de l'élève, sinon celui du responsable légal. */
export function contactPhone(student: StudentPhones): { number: string; guardian: boolean } | null {
  if (filled(student.phone)) return { number: student.phone.trim(), guardian: false };
  if (filled(student.guardianPhone)) {
    return { number: student.guardianPhone.trim(), guardian: true };
  }
  return null;
}

/** Téléphone affiché dans les listes : « 06 11 22 33 44 », « 06 99 88 77 66 (resp.) » ou « — ». */
export function formatContactPhone(student: StudentPhones): string {
  const contact = contactPhone(student);
  if (!contact) return "—";
  return contact.guardian ? `${contact.number} (resp.)` : contact.number;
}

/**
 * Niveau proposé : celui du premier groupe coché (dans l'ordre des coches)
 * qui en a un ; `null` si aucun.
 */
export function suggestLevel(
  groupIds: readonly string[],
  groups: readonly { id: string; levelId: string | null }[],
): string | null {
  const byId = new Map(groups.map((g) => [g.id, g.levelId]));
  for (const id of groupIds) {
    const levelId = byId.get(id);
    if (levelId) return levelId;
  }
  return null;
}

/** Niveau du référentiel, avec sa tranche d'âge facultative (§3.5 bis). */
export interface LevelChoice {
  id: string;
  active: boolean;
  minAge: number | null;
  maxAge: number | null;
}

/**
 * Niveau proposé d'après l'âge au début de la saison : le seul niveau actif
 * dont la tranche contient cet âge ; `null` si aucun ou plusieurs conviennent
 * (le niveau dépend alors du jeu de l'élève), sans date de naissance valide,
 * ou si aucun niveau n'a de tranche.
 */
export function suggestLevelByAge(
  birthDate: string | null | undefined,
  seasonStartDate: string,
  levels: readonly LevelChoice[],
): string | null {
  if (!birthDate || !isValidDate(birthDate)) return null;
  const matches = levels.filter(
    (l) =>
      l.active &&
      (l.minAge !== null || l.maxAge !== null) &&
      isInAgeRange(l, birthDate, seasonStartDate),
  );
  return matches.length === 1 ? (matches[0]?.id ?? null) : null;
}

/**
 * Niveau proposé dans la fiche élève, tant qu'il n'a pas été choisi (§3.5) :
 * celui du premier groupe coché qui en a un, s'il est encore actif ; sans
 * groupe coché, celui que l'âge désigne (`suggestLevelByAge`). "" sinon.
 */
export function proposeLevel(
  groupIds: readonly string[],
  groups: readonly { id: string; levelId: string | null }[],
  levels: readonly LevelChoice[],
  birth?: { birthDate: string | null | undefined; seasonStartDate: string },
): string {
  if (groupIds.length > 0) {
    const id = suggestLevel(groupIds, groups);
    return id && levels.some((l) => l.id === id && l.active) ? id : "";
  }
  return (birth && suggestLevelByAge(birth.birthDate, birth.seasonStartDate, levels)) ?? "";
}

/**
 * Prénom et nom d'un texte saisi « Léa Martin » : le premier mot est le
 * prénom, le reste le nom (« Léa De la Tour » → Léa / De la Tour). Un seul
 * mot donne le prénom.
 */
export function splitFullName(text: string): { firstName: string; lastName: string } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const [firstName = "", ...rest] = words;
  return { firstName, lastName: rest.join(" ") };
}
