import { describe, expect, it } from "vitest";
import {
  courtSchema,
  groupSchema,
  instructorSchema,
  levelSchema,
  type StudentFormValues,
  seasonSchema,
  studentSchema,
  validate,
} from "./validation";

const season = {
  name: " 2026-2027 ",
  startDate: "2026-09-01",
  endDate: "2027-06-30",
  displayStartTime: "08:00",
  displayEndTime: "22:00",
  displayedDays: [6, 1, 2, 3, 4, 5, 1],
  lessonCourtsMax: "",
  childGroupSize: "4",
  adultGroupSize: "6",
};

const student: StudentFormValues = {
  lastName: "Martin",
  firstName: "Léa",
  phone: "06 12 34 56 78",
  birthDate: "",
  levelId: "",
  fftRanking: "",
  email: "",
  guardianName: "",
  guardianPhone: "",
  category: "",
  paidMinutes: "",
};

describe("validation des fiches", () => {
  it("nettoie et convertit une saison valide", () => {
    expect(validate(seasonSchema, season)).toEqual({
      ok: true,
      data: {
        ...season,
        name: "2026-2027",
        displayedDays: [1, 2, 3, 4, 5, 6],
        lessonCourtsMax: null,
        childGroupSize: 4,
        adultGroupSize: 6,
      },
    });
  });

  it("lit les courts réservés aux cours : vide ou de 1 à 99", () => {
    const courts = (lessonCourtsMax: string) =>
      validate(seasonSchema, { ...season, lessonCourtsMax });
    expect(courts(" 2 ")).toMatchObject({ ok: true, data: { lessonCourtsMax: 2 } });
    expect(courts("99")).toMatchObject({ ok: true, data: { lessonCourtsMax: 99 } });
    for (const invalid of ["0", "-1", "100", "1,5", "deux"]) {
      expect(courts(invalid)).toEqual({
        ok: false,
        errors: { lessonCourtsMax: "Nombre de courts invalide (de 1 à 99)." },
      });
    }
  });

  it("lit la taille des groupes : obligatoire, de 1 à 99", () => {
    const sizes = (childGroupSize: string, adultGroupSize: string) =>
      validate(seasonSchema, { ...season, childGroupSize, adultGroupSize });
    expect(sizes(" 1 ", "99")).toMatchObject({
      ok: true,
      data: { childGroupSize: 1, adultGroupSize: 99 },
    });
    for (const invalid of ["0", "100", "", " ", "-1", "4,5", "quatre"]) {
      expect(sizes(invalid, invalid)).toEqual({
        ok: false,
        errors: {
          childGroupSize: "Entre 1 et 99 élèves.",
          adultGroupSize: "Entre 1 et 99 élèves.",
        },
      });
    }
  });

  it("refuse une saison incohérente", () => {
    const result = validate(seasonSchema, {
      ...season,
      name: "  ",
      endDate: "2026-08-31",
      displayEndTime: "07:00",
      displayedDays: [],
    });
    expect(result).toEqual({
      ok: false,
      errors: {
        name: "Le nom de la saison est obligatoire.",
        displayedDays: "Choisissez au moins un jour affiché.",
        endDate: "La date de fin doit suivre la date de début.",
        displayEndTime: "L'heure de fin doit suivre l'heure de début.",
      },
    });
    expect(validate(seasonSchema, { ...season, endDate: "2026-08-31" })).toEqual({
      ok: false,
      errors: { endDate: "La date de fin doit suivre la date de début." },
    });
    expect(validate(seasonSchema, { ...season, displayEndTime: "07:00" })).toEqual({
      ok: false,
      errors: { displayEndTime: "L'heure de fin doit suivre l'heure de début." },
    });
  });

  it("valide un court et un niveau", () => {
    expect(validate(courtSchema, { name: "Court 1", kind: "indoor", active: true }).ok).toBe(true);
    expect(validate(courtSchema, { name: "", kind: "outdoor", active: true })).toEqual({
      ok: false,
      errors: { name: "Le nom du court est obligatoire." },
    });
    expect(
      validate(levelSchema, { label: " Galaxie vert ", minAge: "", maxAge: "", active: true }),
    ).toEqual({
      ok: true,
      data: { label: "Galaxie vert", minAge: null, maxAge: null, active: true },
    });
  });

  it("valide la tranche d'âge d'un niveau comme celle d'un groupe", () => {
    const level = (minAge: string, maxAge: string) =>
      validate(levelSchema, { label: "Baby tennis", minAge, maxAge, active: true });
    expect(level("3", "4")).toMatchObject({ ok: true, data: { minAge: 3, maxAge: 4 } });
    expect(level("18", "")).toMatchObject({ ok: true, data: { minAge: 18, maxAge: null } });
    expect(level("5", "4")).toEqual({
      ok: false,
      errors: { maxAge: "L'âge maximum doit être supérieur à l'âge minimum." },
    });
    expect(level("trois", "")).toEqual({ ok: false, errors: { minAge: "Âge invalide." } });
  });

  it("valide un moniteur (couleur normalisée, champs optionnels vides → null)", () => {
    expect(
      validate(instructorSchema, {
        lastName: "Benali",
        firstName: "Karim",
        phone: "",
        email: "",
        color: "#1d4ed8",
        initials: " KB ",
        active: true,
      }),
    ).toEqual({
      ok: true,
      data: {
        lastName: "Benali",
        firstName: "Karim",
        phone: null,
        email: null,
        color: "#1D4ED8",
        initials: "KB",
        active: true,
      },
    });
    const invalid = validate(instructorSchema, {
      lastName: "Benali",
      firstName: "Karim",
      phone: "abc",
      email: "karim@",
      color: "bleu",
      initials: "ABCDE",
      active: true,
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(Object.keys(invalid.errors).sort()).toEqual(["color", "email", "initials", "phone"]);
    }
  });

  it("valide un groupe (nombres convertis, tranche d'âge cohérente)", () => {
    expect(
      validate(groupSchema, {
        name: "Galaxie vert 1",
        levelId: "",
        minAge: "8",
        maxAge: "",
        maxSize: "6",
        active: true,
      }),
    ).toEqual({
      ok: true,
      data: {
        name: "Galaxie vert 1",
        levelId: null,
        minAge: 8,
        maxAge: null,
        maxSize: 6,
        active: true,
      },
    });
    expect(
      validate(groupSchema, {
        name: "G",
        levelId: "x",
        minAge: "12",
        maxAge: "10",
        maxSize: "6",
        active: true,
      }),
    ).toEqual({
      ok: false,
      errors: { maxAge: "L'âge maximum doit être supérieur à l'âge minimum." },
    });
    expect(
      validate(groupSchema, {
        name: "G",
        levelId: "",
        minAge: "",
        maxAge: "",
        maxSize: "0",
        active: true,
      }),
    ).toEqual({ ok: false, errors: { maxSize: "Nombre d'élèves invalide." } });
  });

  it("accepte un groupe sans effectif maximum", () => {
    expect(
      validate(groupSchema, {
        name: "Mini tennis",
        levelId: "",
        minAge: "",
        maxAge: "",
        maxSize: "  ",
        active: true,
      }),
    ).toMatchObject({ ok: true, data: { maxSize: null } });
  });

  it("valide un élève (téléphone de l'élève ou du responsable)", () => {
    const result = validate(studentSchema, {
      ...student,
      birthDate: "2015-03-12",
      email: "lea@exemple.fr",
    });
    expect(result).toEqual({
      ok: true,
      data: {
        lastName: "Martin",
        firstName: "Léa",
        phone: "06 12 34 56 78",
        birthDate: "2015-03-12",
        levelId: null,
        fftRanking: null,
        email: "lea@exemple.fr",
        guardianName: null,
        guardianPhone: null,
        category: null,
        paidMinutes: null,
      },
    });
    expect(validate(studentSchema, { ...student, birthDate: "2015-02-30" })).toEqual({
      ok: false,
      errors: { birthDate: "Date invalide." },
    });
  });

  it("enregistre catégorie et durée payée, facultatives", () => {
    expect(
      validate(studentSchema, { ...student, category: "adult", paidMinutes: "90" }),
    ).toMatchObject({ ok: true, data: { category: "adult", paidMinutes: 90 } });
    expect(
      validate(studentSchema, { ...student, category: "child", paidMinutes: "60" }),
    ).toMatchObject({ ok: true, data: { category: "child", paidMinutes: 60 } });
    expect(validate(studentSchema, student)).toMatchObject({
      ok: true,
      data: { category: null, paidMinutes: null },
    });
    expect(validate(studentSchema, { ...student, category: "teen", paidMinutes: "120" })).toEqual({
      ok: false,
      errors: {
        category: "Catégorie invalide.",
        paidMinutes: "Durée invalide.",
      },
    });
  });

  it("exige le téléphone de l'élève ou celui du responsable légal", () => {
    const missing = {
      ok: false,
      errors: { phone: "Renseignez le téléphone de l'élève ou celui du responsable légal." },
    };
    expect(validate(studentSchema, { ...student, phone: "" })).toEqual(missing);
    expect(validate(studentSchema, { ...student, phone: "  ", guardianPhone: " " })).toEqual(
      missing,
    );
    // Le responsable seul suffit : le téléphone de l'élève devient nul.
    const guardianOnly = validate(studentSchema, {
      ...student,
      phone: "",
      guardianName: "Paul Martin",
      guardianPhone: "06 99 88 77 66",
    });
    expect(guardianOnly).toMatchObject({
      ok: true,
      data: { phone: null, guardianPhone: "06 99 88 77 66" },
    });
    // Les deux restent possibles.
    expect(validate(studentSchema, { ...student, guardianPhone: "06 99 88 77 66" })).toMatchObject({
      ok: true,
      data: { phone: "06 12 34 56 78" },
    });
    // Signalée avec les autres erreurs, dès le premier enregistrement.
    expect(validate(studentSchema, { ...student, lastName: "", phone: "" })).toEqual({
      ok: false,
      errors: {
        lastName: "Le nom est obligatoire.",
        phone: "Renseignez le téléphone de l'élève ou celui du responsable légal.",
      },
    });
    // Un numéro invalide reste signalé comme tel.
    expect(validate(studentSchema, { ...student, phone: "abc", guardianPhone: "" })).toEqual({
      ok: false,
      errors: { phone: "Numéro de téléphone invalide." },
    });
  });
});
