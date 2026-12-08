import { describe, expect, it } from "vitest";
import type { GroupFormValues } from "@/domain/validation";
import { isAgeRangeEntered, withLevel } from "./ageRange";

const levels = [
  { id: "baby", minAge: 3, maxAge: 4 },
  { id: "mini", minAge: 5, maxAge: 6 },
  { id: "init", minAge: null, maxAge: null },
];

/** Fiche d'un groupe ouverte avec ces valeurs (nouveau groupe : tout vide). */
const form = (patch: Partial<GroupFormValues> = {}): GroupFormValues => ({
  name: "Mercredi",
  levelId: "",
  minAge: "",
  maxAge: "",
  maxSize: "",
  active: true,
  ...patch,
});

/** Ouvre la fiche, puis choisit le niveau, comme la fiche groupe. */
const chooseLevel = (opened: GroupFormValues, levelId: string) =>
  withLevel(opened, levelId, isAgeRangeEntered(opened), levels);

describe("tranche proposée dans la fiche groupe", () => {
  it("pré-remplit un nouveau groupe avec la tranche du niveau, et la vide pour un niveau sans tranche", () => {
    expect(chooseLevel(form(), "baby")).toMatchObject({
      levelId: "baby",
      minAge: "3",
      maxAge: "4",
    });
    const baby = chooseLevel(form(), "baby");
    expect(withLevel(baby, "init", false, levels)).toMatchObject({ minAge: "", maxAge: "" });
    expect(withLevel(baby, "", false, levels)).toMatchObject({
      levelId: "",
      minAge: "",
      maxAge: "",
    });
  });

  it("pré-remplit un groupe existant sans tranche au changement de niveau", () => {
    const existing = form({ levelId: "init", maxSize: "8" });
    expect(isAgeRangeEntered(existing)).toBe(false);
    expect(chooseLevel(existing, "mini")).toEqual({
      ...existing,
      levelId: "mini",
      minAge: "5",
      maxAge: "6",
    });
  });

  it("garde la tranche d'un groupe existant au changement de niveau", () => {
    const narrow = form({ levelId: "init", minAge: "6", maxAge: "8" });
    expect(isAgeRangeEntered(narrow)).toBe(true);
    expect(chooseLevel(narrow, "baby")).toEqual({ ...narrow, levelId: "baby" });
    // Un seul âge renseigné suffit.
    const adults = form({ minAge: "18" });
    expect(chooseLevel(adults, "mini")).toMatchObject({ minAge: "18", maxAge: "" });
  });
});
