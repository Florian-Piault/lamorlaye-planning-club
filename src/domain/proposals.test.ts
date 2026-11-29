import { describe, expect, it } from "vitest";
import type { WeeklySlot } from "./availability";
import {
  EVENING_START,
  MAX_PROPOSALS,
  type ProposalInput,
  type ProposalStudent,
  proposalDuration,
  proposeSlots,
} from "./proposals";

const slot = (weekday: number, startTime: string, endTime: string): WeeklySlot => ({
  weekday,
  startTime,
  endTime,
});

const student = (
  id: string,
  availabilities: WeeklySlot[] = [],
  details: Partial<ProposalStudent> = {},
): ProposalStudent => ({
  id,
  firstName: id,
  lastName: "Test",
  availabilities,
  category: null,
  paidMinutes: null,
  ...details,
});

const WEEK = [1, 2, 3, 4, 5, 6].map((weekday) => slot(weekday, "09:00", "21:00"));
const h = (hours: number, minutes = 0) => hours * 60 + minutes;

/** Un court, un moniteur disponible du lundi au samedi, 9h–21h ; groupe « g ». */
function input(patch: Partial<ProposalInput> = {}): ProposalInput {
  return {
    groupId: "g",
    students: [],
    durationMinutes: 60,
    courts: [{ id: "c1" }],
    instructors: [{ id: "m1", availabilities: WEEK }],
    lessons: [],
    memberships: [],
    weekdays: [1, 2, 3, 4, 5, 6],
    dayStart: h(9),
    dayEnd: h(21),
    lessonCourtsMax: null,
    ...patch,
  };
}

const wednesday = [slot(3, "14:00", "17:00")];
const trio = [student("Léa", wednesday), student("Tom", wednesday), student("Zoé", wednesday)];

describe("proposeSlots", () => {
  it("propose d'abord le mercredi, où les trois élèves et le moniteur sont disponibles", () => {
    const result = proposeSlots(
      input({
        students: trio,
        instructors: [{ id: "m1", availabilities: [slot(3, "09:00", "21:00")] }],
      }),
    );
    const [best] = result.proposals;
    expect(best).toMatchObject({
      weekday: 3,
      start: h(14),
      end: h(15),
      courtId: "c1",
      instructorId: "m1",
    });
    expect(best?.unavailable).toEqual([]);
    // Seul le mercredi a un moniteur ; les créneaux sans aucun élève sont écartés.
    expect(result.proposals.every((p) => p.weekday === 3)).toBe(true);
    expect(result.proposals.map((p) => p.start)).toEqual([
      h(14),
      h(14, 15),
      h(14, 30),
      h(14, 45),
      h(15),
      h(15, 15),
      h(15, 30),
      h(15, 45),
      h(16),
    ]);
    expect(result.reason).toBeNull();
    expect(result.unconstrained).toBe(false);
  });

  it("classe par nombre d'élèves indisponibles et les nomme", () => {
    // Le seul créneau qui convient à tous (15h) est le plus tardif : il passe pourtant devant.
    const students = [
      student("Léa", [slot(3, "15:00", "16:00")]),
      student("Tom", [slot(3, "14:30", "16:00")]),
      student("Zoé", [slot(3, "14:00", "16:00")]),
    ];
    const result = proposeSlots(input({ students, weekdays: [3] }));
    expect(result.proposals.map((p) => [p.start, p.unavailable.map((s) => s.id)])).toEqual([
      [h(15), []],
      [h(14, 30), ["Léa"]],
      [h(14, 45), ["Léa"]],
      [h(14), ["Léa", "Tom"]],
      [h(14, 15), ["Léa", "Tom"]],
    ]);
  });

  it("exclut un créneau dont le court est occupé, ou dont le moniteur est déjà en cours", () => {
    const students = [student("Léa", [slot(3, "14:00", "15:00")])];
    const busy = { weekday: 3, start: h(14), end: h(15), groupId: "autre" };
    const courtTaken = proposeSlots(
      input({
        students,
        instructors: [
          { id: "m1", availabilities: WEEK },
          { id: "m2", availabilities: WEEK },
        ],
        lessons: [{ ...busy, courtId: "c1", instructorId: "m2" }],
      }),
    );
    expect(courtTaken.proposals).toEqual([]);
    expect(courtTaken.reason).toBe("no_free_court");

    const instructorBusy = proposeSlots(
      input({
        students,
        courts: [{ id: "c1" }, { id: "c2" }],
        lessons: [{ ...busy, courtId: "c2", instructorId: "m1" }],
      }),
    );
    expect(instructorBusy.proposals).toEqual([]);
    // Le moniteur est disponible, mais déjà en cours : la raison le dit.
    expect(instructorBusy.reason).toBe("instructors_busy");

    // Un deuxième court et un deuxième moniteur : le créneau revient, avec eux.
    const free = proposeSlots(
      input({
        students,
        courts: [{ id: "c1" }, { id: "c2" }],
        instructors: [
          { id: "m1", availabilities: WEEK },
          { id: "m2", availabilities: WEEK },
        ],
        lessons: [{ ...busy, courtId: "c1", instructorId: "m1" }],
      }),
    );
    expect(free.proposals).toEqual([
      expect.objectContaining({ weekday: 3, start: h(14), courtId: "c2", instructorId: "m2" }),
    ]);
  });

  it("exclut un créneau où la limite de courts serait dépassée", () => {
    const students = [student("Léa", [slot(3, "14:00", "15:00")])];
    const lesson = (courtId: string, instructorId: string, start = h(14)) => ({
      weekday: 3,
      start,
      end: start + 60,
      courtId,
      instructorId,
      groupId: null,
    });
    const club = {
      students,
      courts: [{ id: "c1" }, { id: "c2" }, { id: "c3" }],
      instructors: ["m1", "m2", "m3"].map((id) => ({ id, availabilities: WEEK })),
      lessons: [lesson("c1", "m1"), lesson("c2", "m2")],
    };
    const limited = proposeSlots(input({ ...club, lessonCourtsMax: 2 }));
    expect(limited.proposals).toEqual([]);
    expect(limited.reason).toBe("no_free_court");
    // Limite à 3, ou aucun réglage : le 3e court est proposé.
    expect(proposeSlots(input({ ...club, lessonCourtsMax: 3 })).proposals).toEqual([
      expect.objectContaining({ start: h(14), courtId: "c3", instructorId: "m3" }),
    ]);
    expect(proposeSlots(input({ ...club, lessonCourtsMax: null })).proposals).toHaveLength(1);
    // Deux cours qui se suivent n'occupent qu'un court à la fois : la limite de 2 est tenue.
    const following = proposeSlots(
      input({
        ...club,
        lessons: [lesson("c1", "m1", h(13, 30)), lesson("c2", "m2", h(14, 30))],
        lessonCourtsMax: 2,
      }),
    );
    expect(following.proposals).toEqual([expect.objectContaining({ start: h(14), courtId: "c3" })]);
    // Deux cours qui ne commencent qu'à 14h30 atteignent la limite pendant le créneau 14h–15h.
    const later = proposeSlots(
      input({
        ...club,
        lessons: [lesson("c1", "m1", h(14, 30)), lesson("c2", "m2", h(14, 30))],
        lessonCourtsMax: 2,
      }),
    );
    expect(later.proposals).toEqual([]);
    expect(later.reason).toBe("no_free_court");
  });

  it("compte indisponible un élève déjà en cours avec un autre groupe", () => {
    const students = [student("Léa"), student("Tom")];
    const result = proposeSlots(
      input({
        students,
        weekdays: [3],
        dayStart: h(14),
        dayEnd: h(15),
        courts: [{ id: "c1" }, { id: "c2" }],
        instructors: [
          { id: "m1", availabilities: WEEK },
          { id: "m2", availabilities: WEEK },
        ],
        memberships: [
          { groupId: "g", studentId: "Léa" },
          { groupId: "g", studentId: "Tom" },
          { groupId: "autre", studentId: "Tom" },
        ],
        lessons: [
          {
            weekday: 3,
            start: h(14),
            end: h(15),
            courtId: "c1",
            instructorId: "m1",
            groupId: "autre",
          },
        ],
      }),
    );
    expect(result.proposals).toHaveLength(1);
    expect(result.proposals[0]?.unavailable.map((s) => s.id)).toEqual(["Tom"]);
  });

  it("à disponibilités égales, un groupe d'enfants voit le mercredi et le samedi avant le mardi", () => {
    const children = [
      student("Léa", [], { category: "child" }),
      student("Tom", [], { category: "child" }),
      student("Ana", [], { category: "adult" }),
    ];
    const result = proposeSlots(
      input({ students: children, weekdays: [2, 3, 6], dayStart: h(14), dayEnd: h(15, 30) }),
    );
    expect(result.priority).toBe("child");
    expect(result.unconstrained).toBe(true);
    // Mercredi et samedi d'abord (heure, puis jour), le mardi ensuite.
    expect(result.proposals.map((p) => [p.weekday, p.start])).toEqual([
      [3, h(14)],
      [6, h(14)],
      [3, h(14, 15)],
      [6, h(14, 15)],
      [3, h(14, 30)],
      [6, h(14, 30)],
      [2, h(14)],
      [2, h(14, 15)],
      [2, h(14, 30)],
    ]);
    // Sans catégorie majoritaire (égalité), le mardi garde sa place à l'heure.
    const mixed = proposeSlots(
      input({
        students: [
          student("Léa", [], { category: "child" }),
          student("Ana", [], { category: "adult" }),
        ],
        weekdays: [2, 3, 6],
        dayStart: h(14),
        dayEnd: h(15),
      }),
    );
    expect(mixed.priority).toBeNull();
    expect(mixed.proposals.map((p) => p.weekday)).toEqual([2, 3, 6]);
  });

  it("à disponibilités égales, un groupe d'adultes voit 18h avant 14h", () => {
    const adults = [
      student("Anne", [], { category: "adult" }),
      student("Paul", [], { category: "adult" }),
    ];
    const result = proposeSlots(
      input({
        students: adults,
        weekdays: [2],
        instructors: [
          { id: "m1", availabilities: [slot(2, "14:00", "15:00"), slot(2, "18:00", "19:00")] },
        ],
      }),
    );
    expect(result.priority).toBe("adult");
    expect(result.proposals.map((p) => p.start)).toEqual([h(18), h(14)]);
    expect(result.proposals[0]?.start).toBe(EVENING_START);
    // Sans catégorie, l'heure la plus tôt passe devant.
    const plain = proposeSlots(
      input({
        students: [student("Anne"), student("Paul")],
        weekdays: [2],
        instructors: [
          { id: "m1", availabilities: [slot(2, "14:00", "15:00"), slot(2, "18:00", "19:00")] },
        ],
      }),
    );
    expect(plain.priority).toBeNull();
    expect(plain.proposals.map((p) => p.start)).toEqual([h(14), h(18)]);
  });

  it("rend au plus 10 propositions, une par jour et heure", () => {
    const result = proposeSlots(
      input({
        students: [student("Léa")],
        courts: [{ id: "c1" }, { id: "c2" }],
        instructors: [
          { id: "m1", availabilities: WEEK },
          { id: "m2", availabilities: WEEK },
        ],
      }),
    );
    expect(result.proposals).toHaveLength(MAX_PROPOSALS);
    const keys = result.proposals.map((p) => `${p.weekday}-${p.start}`);
    expect(new Set(keys).size).toBe(MAX_PROPOSALS);
    // Le premier court et le premier moniteur sont retenus.
    expect(result.proposals.every((p) => p.courtId === "c1" && p.instructorId === "m1")).toBe(true);
  });

  it("sans moniteur disponible, ne propose rien et le dit", () => {
    const result = proposeSlots(
      input({ students: trio, instructors: [{ id: "m1", availabilities: [] }] }),
    );
    expect(result.proposals).toEqual([]);
    expect(result.reason).toBe("no_instructor");
    // Moniteurs disponibles, mais jamais quand un élève l'est.
    const elsewhere = proposeSlots(
      input({
        students: trio,
        instructors: [{ id: "m1", availabilities: [slot(1, "09:00", "12:00")] }],
      }),
    );
    expect(elsewhere.reason).toBe("no_instructor");
  });

  it("sans créneau où un élève au moins est disponible, donne « aucune disponibilité commune »", () => {
    const result = proposeSlots(input({ students: [student("Léa", [slot(7, "10:00", "12:00")])] }));
    expect(result.proposals).toEqual([]);
    expect(result.reason).toBe("no_common_availability");
  });

  it("respecte la durée, l'amplitude et le pas de 15 min", () => {
    const result = proposeSlots(
      input({
        students: [student("Léa", [slot(3, "20:00", "21:00")])],
        durationMinutes: 90,
        dayEnd: h(21),
      }),
    );
    expect(result.proposals).toEqual([]);
    const ninety = proposeSlots(
      input({
        students: [student("Léa", [slot(3, "19:00", "20:30")])],
        durationMinutes: 90,
        dayStart: h(8, 10),
      }),
    );
    expect(ninety.proposals.map((p) => [p.start, p.end])).toEqual([[h(19), h(20, 30)]]);
  });
});

describe("proposalDuration", () => {
  it("prend la durée payée majoritaire, sinon 1h", () => {
    expect(proposalDuration([{ paidMinutes: 90 }, { paidMinutes: 90 }, { paidMinutes: 60 }])).toBe(
      90,
    );
    expect(proposalDuration([{ paidMinutes: 90 }, { paidMinutes: null }])).toBe(90);
    expect(proposalDuration([{ paidMinutes: null }])).toBe(60);
    expect(proposalDuration([])).toBe(60);
    // Égalité : 1h.
    expect(proposalDuration([{ paidMinutes: 90 }, { paidMinutes: 60 }])).toBe(60);
  });
});
