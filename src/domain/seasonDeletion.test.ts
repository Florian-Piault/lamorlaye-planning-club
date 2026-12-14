import { describe, expect, it } from "vitest";
import {
  confirmsSeasonName,
  deletionConsequence,
  deletionSummary,
  ownStudentsLine,
  type SeasonDeletionCounts,
  seasonToReactivate,
  studentsInNoOtherSeason,
} from "./seasonDeletion";

const counts = (values: Partial<SeasonDeletionCounts> = {}): SeasonDeletionCounts => ({
  courts: 0,
  instructors: 0,
  groups: 0,
  students: 0,
  lessons: 0,
  closures: 0,
  ownStudents: 0,
  ...values,
});

describe("suppression d'une saison : récapitulatif", () => {
  it("donne les comptes dans l'ordre, sans les lignes à zéro", () => {
    expect(
      deletionSummary(
        counts({
          courts: 4,
          instructors: 6,
          groups: 18,
          students: 112,
          lessons: 54,
          closures: 3,
          ownStudents: 9,
        }),
      ),
    ).toBe("4 courts, 6 moniteurs, 18 groupes, 112 élèves, 54 cours, 3 fermetures");
    expect(deletionSummary(counts({ courts: 1, students: 1, lessons: 1, closures: 1 }))).toBe(
      "1 court, 1 élève, 1 cours, 1 fermeture",
    );
    expect(deletionSummary(counts({ instructors: 1, groups: 2 }))).toBe("1 moniteur, 2 groupes");
    expect(deletionSummary(counts())).toBeNull();
  });

  it("distingue les élèves inscrits dans aucune autre saison, ligne absente si aucun", () => {
    expect(ownStudentsLine(9)).toBe(
      "dont 9 inscrits dans aucune autre saison : leurs fiches seront perdues",
    );
    expect(ownStudentsLine(1)).toBe(
      "dont 1 inscrit dans aucune autre saison : sa fiche sera perdue",
    );
    expect(ownStudentsLine(0)).toBeNull();
  });
});

describe("suppression d'une saison : élèves inscrits dans aucune autre saison", () => {
  const student = (lastName: string, firstName: string, birthDate: string | null = null) => ({
    lastName,
    firstName,
    birthDate,
  });

  it("suit la règle des doublons : nom et prénom sans casse ni accents, date si connue des deux", () => {
    const own = [
      student("Martin", "Léa", "2017-03-12"),
      student("Durand", "Tom", "2016-01-12"),
      student("Petit", "Zoé"),
      student("Bernard", "Inès", "2015-05-05"),
      student("Moreau", "Hugo"),
    ];
    const others = [
      // Même personne : casse et accents différents, même date.
      student("MARTIN", "Lea", "2017-03-12"),
      // Homonyme né un autre jour : autre personne.
      student("Durand", "Tom", "2016-01-13"),
      // Date connue d'un seul côté : même personne.
      student("petit", "zoe", "2018-02-02"),
      student("Bernard", "Inès"),
    ];
    expect(studentsInNoOtherSeason(own, others).map((s) => s.firstName)).toEqual(["Tom", "Hugo"]);
  });

  it("tous les élèves sont propres à la saison s'il n'y a pas d'autre saison", () => {
    const own = [student("Martin", "Léa"), student("Martin", "Léa")];
    expect(studentsInNoOtherSeason(own, [])).toHaveLength(2);
  });
});

describe("suppression d'une saison : conséquence sur la saison en cours", () => {
  const season = (id: string, startDate: string, status: "active" | "archived") => ({
    id,
    name: `${startDate.slice(0, 4)}-${Number(startDate.slice(0, 4)) + 1}`,
    startDate,
    status,
  });
  const s2024 = season("a", "2024-09-01", "archived");
  const s2025 = season("b", "2025-09-01", "archived");
  const s2026 = season("c", "2026-09-01", "active");

  it("saison en cours : la saison terminée la plus récente redevient la saison en cours", () => {
    const all = [s2024, s2026, s2025];
    expect(seasonToReactivate(s2026, all)).toBe(s2025);
    expect(deletionConsequence(s2026, all)).toBe(
      "La saison « 2025-2026 » redeviendra la saison en cours, et modifiable.",
    );
  });

  it("seule saison : le club n'aura plus de saison", () => {
    expect(seasonToReactivate(s2026, [s2026])).toBeNull();
    expect(deletionConsequence(s2026, [s2026])).toBe(
      "Le club n'aura plus de saison : il faudra en créer une.",
    );
  });

  it("saison terminée : rien", () => {
    expect(seasonToReactivate(s2025, [s2024, s2025, s2026])).toBeNull();
    expect(deletionConsequence(s2025, [s2024, s2025, s2026])).toBeNull();
  });
});

describe("suppression d'une saison : nom à retaper", () => {
  it("respecte la casse et ignore les espaces de début et de fin", () => {
    expect(confirmsSeasonName("2026-2027", "2026-2027")).toBe(true);
    expect(confirmsSeasonName("  2026-2027 ", "2026-2027")).toBe(true);
    expect(confirmsSeasonName("Saison Été", "Saison Été")).toBe(true);
    expect(confirmsSeasonName("saison été", "Saison Été")).toBe(false);
    expect(confirmsSeasonName("Saison Ete", "Saison Été")).toBe(false);
    expect(confirmsSeasonName("2026-202", "2026-2027")).toBe(false);
    expect(confirmsSeasonName("2026 - 2027", "2026-2027")).toBe(false);
    expect(confirmsSeasonName("", "2026-2027")).toBe(false);
  });
});
