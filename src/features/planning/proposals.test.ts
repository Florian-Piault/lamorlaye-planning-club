import { describe, expect, it } from "vitest";
import type { Lesson } from "@/db/schema";
import type { ProposalStudent } from "@/domain/proposals";
import {
  initialProposalDuration,
  NO_PROPOSAL_MESSAGES,
  type ProposalSource,
  priorityText,
  proposalSlotLabel,
  proposalSourceOn,
  proposalsFor,
  unavailableSummary,
} from "./proposals";

const student = (id: string, details: Record<string, unknown> = {}) => ({
  id,
  firstName: id,
  lastName: "Martin",
  birthDate: null,
  availabilities: [],
  category: null,
  paidMinutes: null,
  ...details,
});

/** Saison du mercredi seulement, 14h–16h ; deux courts dont un archivé, deux moniteurs dont un archivé. */
function source(students: Record<string, unknown>[]): ProposalSource {
  const wednesday = [{ weekday: 3, startTime: "09:00", endTime: "20:00" }];
  return {
    refs: {
      courts: [
        { id: "archivé", name: "Court 0", active: false },
        { id: "c1", name: "Court 1", active: true },
      ],
      instructors: [
        {
          id: "ancien",
          firstName: "Paul",
          lastName: "Test",
          active: false,
          availabilities: wednesday,
        },
        { id: "m1", firstName: "Julie", lastName: "Test", active: true, availabilities: wednesday },
      ],
      students,
      memberships: students.map((s) => ({ groupId: "g", studentId: s.id as string })),
    } as unknown as ProposalSource["refs"],
    lessons: [],
    season: {
      startDate: "2026-09-01",
      displayStartTime: "14:00",
      displayEndTime: "16:00",
      displayedDays: [2, 3],
      lessonCourtsMax: null,
    },
  };
}

describe("proposalsFor", () => {
  it("ne retient que les courts et moniteurs actifs, les jours et l'amplitude de la saison", () => {
    const result = proposalsFor(source([student("Léa")]), "g", 60);
    expect(result.proposals.map((p) => [p.weekday, p.start, p.courtId, p.instructorId])).toEqual([
      [3, 14 * 60, "c1", "m1"],
      [3, 14 * 60 + 15, "c1", "m1"],
      [3, 14 * 60 + 30, "c1", "m1"],
      [3, 14 * 60 + 45, "c1", "m1"],
      [3, 15 * 60, "c1", "m1"],
    ]);
  });

  it("prend la catégorie proposée d'après la date de naissance quand elle est vide", () => {
    const kids = [
      student("Léa", { birthDate: "2017-05-01" }),
      student("Tom", { birthDate: "2018-05-01" }),
    ];
    expect(proposalsFor(source(kids), "g", 60).priority).toBe("child");
    // Une catégorie renseignée l'emporte sur la date de naissance.
    const adults = kids.map((s) => ({ ...s, category: "adult" }));
    expect(proposalsFor(source(adults), "g", 60).priority).toBe("adult");
  });

  it("ouvre sur la durée payée majoritaire des élèves du groupe", () => {
    const students = [
      student("Léa", { paidMinutes: 90 }),
      student("Tom", { paidMinutes: 90 }),
      student("Zoé", { paidMinutes: 60 }),
    ];
    expect(initialProposalDuration(source(students), "g")).toBe(90);
    expect(initialProposalDuration(source([student("Léa")]), "g")).toBe(60);
  });
});

describe("proposalSourceOn", () => {
  /** Cours du mercredi à 14h sur l'unique court, avec l'unique moniteur. */
  const lesson = (id: string, dates: Partial<Lesson>) =>
    ({
      id,
      previousLessonId: null,
      effectiveFrom: "2026-09-01",
      effectiveTo: null,
      weekday: 3,
      startTime: "14:00",
      durationMinutes: 60,
      courtId: "c1",
      instructorId: "m1",
      groupId: "autre",
      ...dates,
    }) as Lesson;
  const { refs, season } = source([student("Léa")]);
  const club = { ...season, endDate: "2027-06-30" };
  const starts = (lessons: Lesson[], today: string) =>
    proposalsFor(proposalSourceOn(refs, lessons, club, today), "g", 60).proposals.map(
      (p) => p.start,
    );

  it("ne compte que les cours du planning habituel en vigueur à la date de référence", () => {
    const stopped = lesson("arrêté", { effectiveTo: "2026-10-31" });
    const later = lesson("plus tard", { effectiveFrom: "2026-12-01" });
    // Le 4 novembre, ni le cours arrêté ni celui qui commence en décembre ne prennent 14h.
    expect(starts([stopped, later], "2026-11-04")).toContain(14 * 60);
    // En décembre, le second est en vigueur : 14h n'est plus libre.
    expect(starts([stopped, later], "2026-12-02")).not.toContain(14 * 60);
    // Avant la saison, la date est ramenée à son début : le cours arrêté fin octobre compte.
    expect(starts([stopped], "2026-07-14")).not.toContain(14 * 60);
  });
});

describe("mise en mots", () => {
  const named = (firstName: string, lastName: string) =>
    ({ firstName, lastName }) as ProposalStudent;

  it("résume les élèves indisponibles, par ordre alphabétique", () => {
    expect(unavailableSummary([])).toBe("Tous les élèves disponibles");
    expect(unavailableSummary([named("Tom", "Petit")])).toBe("1 élève indisponible : Tom Petit");
    expect(unavailableSummary([named("Tom", "Petit"), named("Léa", "Martin")])).toBe(
      "2 élèves indisponibles : Léa Martin, Tom Petit",
    );
  });

  it("nomme le créneau et la priorité", () => {
    expect(proposalSlotLabel({ weekday: 3, start: 14 * 60, end: 15 * 60 + 30 })).toBe(
      "Mercredi 14:00–15:30",
    );
    expect(priorityText("child")).toBe("Groupe d'enfants : mercredi et samedi en priorité.");
    expect(priorityText("adult")).toBe("Groupe d'adultes : le soir (à partir de 18h) en priorité.");
    expect(priorityText(null)).toBeNull();
  });

  it("conseille selon la raison : moniteurs sans disponibilités ou déjà en cours", () => {
    expect(NO_PROPOSAL_MESSAGES.no_instructor).toContain("Complétez les disponibilités");
    expect(NO_PROPOSAL_MESSAGES.instructors_busy).toContain("ont déjà un cours");
    expect(NO_PROPOSAL_MESSAGES.instructors_busy).not.toContain("Complétez");
  });
});
