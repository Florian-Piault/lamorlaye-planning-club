/**
 * Tranche proposée dans la fiche groupe (docs/SPECS.md §3.4, lot L33), sur le
 * modèle du niveau proposé de l'élève : tant que la tranche n'a pas été
 * saisie, elle suit celle du niveau choisi.
 */
import { levelAgeRange } from "@/domain/groups";
import type { GroupFormValues } from "@/domain/validation";

type Range = Pick<GroupFormValues, "minAge" | "maxAge">;

/**
 * La tranche compte-t-elle comme saisie à l'ouverture de la fiche ? Oui dès
 * qu'un des deux âges est renseigné : un groupe existant garde sa tranche.
 */
export function isAgeRangeEntered(values: Range): boolean {
  return values.minAge !== "" || values.maxAge !== "";
}

/**
 * Valeurs après le choix d'un niveau : tranche saisie gardée, sinon remplacée
 * par celle du niveau (vidée si le niveau n'en a pas).
 */
export function withLevel<V extends GroupFormValues>(
  values: V,
  levelId: string,
  rangeEntered: boolean,
  levels: readonly { id: string; minAge: number | null; maxAge: number | null }[],
): V {
  if (rangeEntered) return { ...values, levelId };
  const range = levelAgeRange(levelId || null, levels);
  return {
    ...values,
    levelId,
    minAge: range.minAge?.toString() ?? "",
    maxAge: range.maxAge?.toString() ?? "",
  };
}
