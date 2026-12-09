import { describe, expect, it } from "vitest";
import {
  contactPhone,
  formatContactPhone,
  hasContactPhone,
  matchesStudentFilters,
  missingFieldsText,
  missingRequiredFields,
  NO_GROUP,
  proposeCategory,
  proposeLevel,
  splitFullName,
  suggestLevel,
  suggestLevelByAge,
} from "./students";

describe("téléphone de l'élève ou du responsable légal", () => {
  it("exige au moins un des deux numéros", () => {
    expect(hasContactPhone({ phone: "0611223344", guardianPhone: null })).toBe(true);
    expect(hasContactPhone({ phone: null, guardianPhone: "0699887766" })).toBe(true);
    expect(hasContactPhone({ phone: " ", guardianPhone: "" })).toBe(false);
    expect(hasContactPhone({ phone: null, guardianPhone: undefined })).toBe(false);
  });

  it("affiche le numéro de l'élève, sinon celui du responsable suivi de « (resp.) »", () => {
    const both = { phone: "06 11 22 33 44", guardianPhone: "06 99 88 77 66" };
    expect(contactPhone(both)).toEqual({ number: "06 11 22 33 44", guardian: false });
    expect(formatContactPhone(both)).toBe("06 11 22 33 44");
    expect(formatContactPhone({ phone: null, guardianPhone: " 06 99 88 77 66 " })).toBe(
      "06 99 88 77 66 (resp.)",
    );
    expect(formatContactPhone({ phone: "", guardianPhone: null })).toBe("—");
    expect(contactPhone({ phone: "", guardianPhone: null })).toBeNull();
  });
});

describe("niveau proposé depuis les groupes", () => {
  const groups = [
    { id: "g1", levelId: null },
    { id: "g2", levelId: "l-vert" },
    { id: "g3", levelId: "l-rouge" },
  ];

  it("prend le niveau du premier groupe coché qui en a un", () => {
    expect(suggestLevel(["g3", "g2"], groups)).toBe("l-rouge");
    expect(suggestLevel(["g1", "g2"], groups)).toBe("l-vert");
    expect(suggestLevel(["g1"], groups)).toBeNull();
    expect(suggestLevel([], groups)).toBeNull();
    expect(suggestLevel(["inconnu"], groups)).toBeNull();
  });
});

describe("niveau proposé d'après l'âge (tranche des niveaux)", () => {
  const SEASON = "2026-09-01";
  const level = (id: string, minAge: number | null, maxAge: number | null, active = true) => ({
    id,
    active,
    minAge,
    maxAge,
  });
  const baby = level("baby", 3, 4);
  const mini = level("mini", 5, 6);
  const initiation = level("init", 6, 10);
  const entrainement = level("entr", null, null);
  const levels = [baby, mini, initiation, entrainement];
  const groups = [
    { id: "g-mini", levelId: "mini" },
    { id: "g-sans", levelId: null },
  ];
  /** 4 ans au 1er septembre 2026. */
  const fourYears = { birthDate: "2022-03-12", seasonStartDate: SEASON };

  it("sans groupe coché, un seul niveau convient : il est proposé", () => {
    expect(suggestLevelByAge("2022-03-12", SEASON, levels)).toBe("baby");
    expect(proposeLevel([], groups, levels, fourYears)).toBe("baby");
    // L'âge est celui du début de la saison : 4 ans le 1er septembre, 5 ans le 2.
    expect(
      proposeLevel([], groups, levels, { birthDate: "2021-09-02", seasonStartDate: SEASON }),
    ).toBe("baby");
    expect(
      proposeLevel([], groups, levels, { birthDate: "2021-09-01", seasonStartDate: SEASON }),
    ).toBe("mini");
  });

  it("deux niveaux conviennent : rien n'est proposé", () => {
    // 6 ans : Mini tennis (5–6) et Initiation (6–10).
    const sixYears = { birthDate: "2020-01-15", seasonStartDate: SEASON };
    expect(suggestLevelByAge(sixYears.birthDate, SEASON, levels)).toBeNull();
    expect(proposeLevel([], groups, levels, sixYears)).toBe("");
  });

  it("aucun niveau ne convient, aucun n'a de tranche ou la date manque : rien n'est proposé", () => {
    expect(
      proposeLevel([], groups, levels, { birthDate: "1990-05-01", seasonStartDate: SEASON }),
    ).toBe("");
    expect(proposeLevel([], groups, [entrainement, level("x", null, null)], fourYears)).toBe("");
    expect(proposeLevel([], groups, levels, { birthDate: "", seasonStartDate: SEASON })).toBe("");
    expect(proposeLevel([], groups, levels)).toBe("");
  });

  it("un niveau archivé n'est ni proposé ni compté", () => {
    const archivedBaby = level("baby", 3, 4, false);
    expect(proposeLevel([], groups, [archivedBaby, mini], fourYears)).toBe("");
    // Seul le niveau actif reste : il est proposé.
    const twin = level("baby-2", 3, 4);
    expect(proposeLevel([], groups, [archivedBaby, twin], fourYears)).toBe("baby-2");
  });

  it("un groupe coché l'emporte sur l'âge", () => {
    expect(proposeLevel(["g-mini"], groups, levels, fourYears)).toBe("mini");
    // Groupe coché sans niveau : rien n'est proposé, pas même d'après l'âge.
    expect(proposeLevel(["g-sans"], groups, levels, fourYears)).toBe("");
    // Niveau du groupe archivé : pas proposé.
    expect(proposeLevel(["g-mini"], groups, [baby, level("mini", 5, 6, false)], fourYears)).toBe(
      "",
    );
  });
});

describe("catégorie proposée", () => {
  it("propose Enfant avant 18 ans au début de la saison, Adulte ensuite", () => {
    expect(proposeCategory("2017-05-04", "2026-09-01")).toBe("child");
    // 18 ans la veille du début de saison : adulte ; le lendemain : encore enfant.
    expect(proposeCategory("2008-08-31", "2026-09-01")).toBe("adult");
    expect(proposeCategory("2008-09-01", "2026-09-01")).toBe("adult");
    expect(proposeCategory("2008-09-02", "2026-09-01")).toBe("child");
    expect(proposeCategory("1980-01-01", "2026-09-01")).toBe("adult");
  });

  it("ne propose rien sans date de naissance valide", () => {
    expect(proposeCategory("", "2026-09-01")).toBeNull();
    expect(proposeCategory(null, "2026-09-01")).toBeNull();
    expect(proposeCategory("2017-02-30", "2026-09-01")).toBeNull();
  });
});

describe("filtres Catégorie et Durée payée", () => {
  const galaxie = [{ id: "g-vert" }];
  // Dans l'ordre : adulte en 1h30 du groupe, sans plage ; enfant en 1h hors groupe, sans plage ;
  // non renseigné du groupe, avec plages ; adulte en 1h30 hors groupe, avec plages.
  const students: Parameters<typeof matchesStudentFilters>[0][] = [
    { category: "adult", paidMinutes: 90, hasAvailabilities: false, groups: galaxie },
    { category: "child", paidMinutes: 60, hasAvailabilities: false, groups: [] },
    { category: null, paidMinutes: null, hasAvailabilities: true, groups: galaxie },
    { category: "adult", paidMinutes: 90, hasAvailabilities: true, groups: [] },
  ];
  const none = { category: "", paidMinutes: "", groupId: "", missingOnly: false } as const;
  type Filters = Parameters<typeof matchesStudentFilters>[1];
  const pass = (filters: Partial<Filters>) =>
    students.map((s) => matchesStudentFilters(s, { ...none, ...filters }));

  it("laisse tout passer sans filtre", () => {
    expect(pass({})).toEqual([true, true, true, true]);
  });

  it("filtre sur une valeur ou sur l'absence de valeur", () => {
    expect(pass({ category: "adult" })).toEqual([true, false, false, true]);
    expect(pass({ paidMinutes: "60" })).toEqual([false, true, false, false]);
    expect(pass({ category: "none" })).toEqual([false, false, true, false]);
    expect(pass({ paidMinutes: "none" })).toEqual([false, false, true, false]);
  });

  it("combine les deux filtres", () => {
    expect(pass({ category: "adult", paidMinutes: "90" })).toEqual([true, false, false, true]);
    expect(pass({ category: "adult", paidMinutes: "60" })).toEqual([false, false, false, false]);
  });

  it("se combine avec le groupe et « Disponibilités non renseignées »", () => {
    expect(pass({ category: "adult", groupId: "g-vert" })).toEqual([true, false, false, false]);
    expect(pass({ paidMinutes: "90", missingOnly: true })).toEqual([true, false, false, false]);
    expect(pass({ category: "none", groupId: "g-vert", missingOnly: true })).toEqual([
      false,
      false,
      false,
      false,
    ]);
    expect(pass({ groupId: "g-vert", missingOnly: true })).toEqual([true, false, false, false]);
  });

  it("« Sans groupe » ne garde que les élèves sans groupe, combiné aux autres filtres", () => {
    expect(pass({ groupId: NO_GROUP })).toEqual([false, true, false, true]);
    expect(pass({ groupId: NO_GROUP, category: "adult" })).toEqual([false, false, false, true]);
    expect(pass({ groupId: NO_GROUP, missingOnly: true })).toEqual([false, true, false, false]);
    expect(pass({ groupId: NO_GROUP, paidMinutes: "none" })).toEqual([false, false, false, false]);
  });
});

describe("prénom et nom d'une recherche", () => {
  it("découpe « Prénom Nom »", () => {
    expect(splitFullName("Léa Martin")).toEqual({ firstName: "Léa", lastName: "Martin" });
    expect(splitFullName("  Léa   De la Tour ")).toEqual({
      firstName: "Léa",
      lastName: "De la Tour",
    });
    expect(splitFullName("Léa")).toEqual({ firstName: "Léa", lastName: "" });
    expect(splitFullName("  ")).toEqual({ firstName: "", lastName: "" });
  });
});

describe("élève incomplet (données de la composition)", () => {
  const complete = {
    birthDate: "2015-03-12",
    paidMinutes: 60,
    levelId: "l1",
    hasAvailabilities: true,
  };

  it("ne signale rien pour une fiche complète", () => {
    expect(missingRequiredFields(complete)).toEqual([]);
  });

  it("liste les données manquantes dans l'ordre de la bulle", () => {
    const missing = missingRequiredFields({
      birthDate: null,
      paidMinutes: null,
      levelId: null,
      hasAvailabilities: false,
    });
    expect(missing).toEqual(["date de naissance", "durée payée", "niveau", "disponibilités"]);
    expect(missingFieldsText(missing)).toBe(
      "À compléter : date de naissance, durée payée, niveau, disponibilités",
    );
  });

  it("tient une date de naissance invalide pour manquante", () => {
    expect(missingRequiredFields({ ...complete, birthDate: "2015-02-30" })).toEqual([
      "date de naissance",
    ]);
  });

  it("signale seulement ce qui manque", () => {
    expect(missingRequiredFields({ ...complete, levelId: null, hasAvailabilities: false })).toEqual(
      ["niveau", "disponibilités"],
    );
  });
});
