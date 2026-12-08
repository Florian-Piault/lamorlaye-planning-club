import { describe, expect, it } from "vitest";
import type { WeeklySlot } from "./availability";
import { type GlobalProposalInput, proposeForGroups } from "./globalProposals";
import type { ProposalStudent } from "./proposals";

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

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

/** Deux courts, un moniteur disponible du lundi au samedi, 9h–21h ; aucun groupe. */
function input(patch: Partial<GlobalProposalInput> = {}): GlobalProposalInput {
  return {
    groups: [],
    courts: [{ id: "c1" }, { id: "c2" }],
    instructors: [
      { id: "m1", availabilities: [1, 2, 3, 4, 5, 6].map((d) => slot(d, "09:00", "21:00")) },
    ],
    lessons: [],
    memberships: [],
    weekdays: [1, 2, 3, 4, 5, 6],
    dayStart: h(9),
    dayEnd: h(21),
    lessonCourtsMax: null,
    ...patch,
  };
}

/** Composition des groupes, telle que la lit le moteur. */
const memberships = (groups: GlobalProposalInput["groups"]) =>
  groups.flatMap((g) => g.students.map((s) => ({ groupId: g.groupId, studentId: s.id })));

describe("proposeForGroups", () => {
  it("donne le samedi 10h au groupe le plus contraint ; l'autre, sans moniteur libre, est listé avec sa raison", () => {
    const saturday10 = [slot(6, "10:00", "11:00")];
    // « Loisir » peut aussi commencer à 10h15 (un élève indisponible) : deux créneaux
    // possibles contre un seul pour « Tournoi ». Il est donné en premier : seul
    // le classement par contrainte fait passer « Tournoi » devant.
    const groups = [
      {
        groupId: "Loisir",
        name: "Loisir",
        students: [student("Léa", saturday10), student("Tom", [slot(6, "10:00", "11:15")])],
      },
      {
        groupId: "Tournoi",
        name: "Tournoi",
        students: [student("Zoé", saturday10), student("Hugo", saturday10)],
      },
    ];
    const result = proposeForGroups(
      input({
        groups,
        memberships: memberships(groups),
        instructors: [{ id: "m1", availabilities: [slot(6, "09:00", "13:00")] }],
      }),
    );
    expect(
      result.placed.map(({ groupId, proposal }) => ({
        groupId,
        weekday: proposal.weekday,
        start: proposal.start,
        instructorId: proposal.instructorId,
      })),
    ).toEqual([{ groupId: "Tournoi", weekday: 6, start: h(10), instructorId: "m1" }]);
    expect(result.unplacedGroups).toEqual([{ groupId: "Loisir", reason: "instructors_busy" }]);
  });

  it("liste dans les non placés l'élève indisponible sur la proposition de son groupe", () => {
    const wednesday = [slot(3, "14:00", "16:00")];
    const groups = [
      {
        groupId: "Mini tennis",
        name: "Mini tennis",
        students: [
          student("Léa", wednesday),
          student("Zoé", wednesday),
          student("Tom", [slot(1, "09:00", "10:00")]),
        ],
      },
    ];
    const result = proposeForGroups(
      input({
        groups,
        memberships: memberships(groups),
        instructors: [{ id: "m1", availabilities: [slot(3, "09:00", "21:00")] }],
      }),
    );
    expect(result.placed.map((p) => [p.groupId, p.proposal.weekday, p.proposal.start])).toEqual([
      ["Mini tennis", 3, h(14)],
    ]);
    expect(result.unplacedStudents.map((u) => [u.groupId, u.student.id])).toEqual([
      ["Mini tennis", "Tom"],
    ]);
    expect(result.unplacedGroups).toEqual([]);
  });

  it("une proposition retenue occupe son moniteur pour les groupes suivants", () => {
    const wednesday = [slot(3, "14:00", "16:00")];
    const groups = [
      { groupId: "A", name: "A", students: [student("Léa", wednesday)] },
      { groupId: "B", name: "B", students: [student("Tom", wednesday)] },
    ];
    const result = proposeForGroups(input({ groups, memberships: memberships(groups) }));
    // Un seul moniteur : le second groupe passe après le premier, pas en même temps.
    expect(result.placed.map((p) => [p.groupId, p.proposal.start, p.proposal.end])).toEqual([
      ["A", h(14), h(15)],
      ["B", h(15), h(16)],
    ]);
  });

  it("une proposition retenue occupe son court pour les groupes suivants", () => {
    const wednesday = [slot(3, "14:00", "15:00")];
    const groups = [
      { groupId: "A", name: "A", students: [student("Léa", wednesday)] },
      { groupId: "B", name: "B", students: [student("Tom", wednesday)] },
    ];
    const week = [slot(3, "09:00", "21:00")];
    const result = proposeForGroups(
      input({
        groups,
        memberships: memberships(groups),
        instructors: [
          { id: "m1", availabilities: week },
          { id: "m2", availabilities: week },
        ],
      }),
    );
    expect(
      result.placed.map((p) => [p.groupId, p.proposal.courtId, p.proposal.instructorId]),
    ).toEqual([
      ["A", "c1", "m1"],
      ["B", "c2", "m2"],
    ]);
  });

  it("une proposition retenue compte dans la limite de courts pour les groupes suivants", () => {
    // A ne peut venir que de 14h à 15h ; B de 14h à 16h. Deux courts, deux moniteurs.
    const groups = [
      { groupId: "A", name: "A", students: [student("Léa", [slot(3, "14:00", "15:00")])] },
      { groupId: "B", name: "B", students: [student("Tom", [slot(3, "14:00", "16:00")])] },
    ];
    const week = [slot(3, "09:00", "21:00")];
    const club = {
      groups,
      memberships: memberships(groups),
      instructors: [
        { id: "m1", availabilities: week },
        { id: "m2", availabilities: week },
      ],
    };
    const placed = (lessonCourtsMax: number | null) =>
      proposeForGroups(input({ ...club, lessonCourtsMax })).placed.map((p) => [
        p.groupId,
        p.proposal.start,
        p.proposal.courtId,
      ]);
    // Sans limite, B prend le second court en même temps que A.
    expect(placed(null)).toEqual([
      ["A", h(14), "c1"],
      ["B", h(14), "c2"],
    ]);
    // Un seul court réservé aux cours : B attend la fin du cours de A.
    expect(placed(1)).toEqual([
      ["A", h(14), "c1"],
      ["B", h(15), "c1"],
    ]);
  });

  it("un élève de deux groupes n'est pas proposé deux fois au même moment", () => {
    const lea = student("Léa", [slot(3, "14:00", "16:00")]);
    const groups = [
      { groupId: "A", name: "A", students: [lea] },
      { groupId: "B", name: "B", students: [lea, student("Tom", [slot(3, "14:00", "16:00")])] },
    ];
    const week = [slot(3, "09:00", "21:00")];
    const result = proposeForGroups(
      input({
        groups,
        memberships: memberships(groups),
        instructors: [
          { id: "m1", availabilities: week },
          { id: "m2", availabilities: week },
        ],
      }),
    );
    const b = result.placed.find((p) => p.groupId === "B");
    // Léa est en cours avec A de 14h à 15h : B commence à 15h, quand tous peuvent venir.
    expect(b?.proposal.start).toBe(h(15));
    expect(b?.proposal.unavailable).toEqual([]);
  });

  it("prend la durée payée par la plupart des élèves du groupe", () => {
    const groups = [
      {
        groupId: "Adultes",
        name: "Adultes",
        students: [
          student("Anne", [slot(1, "18:00", "21:00")], { paidMinutes: 90 }),
          student("Paul", [slot(1, "18:00", "21:00")], { paidMinutes: 90 }),
        ],
      },
    ];
    const [placed] = proposeForGroups(input({ groups, memberships: memberships(groups) })).placed;
    expect(placed && placed.proposal.end - placed.proposal.start).toBe(90);
  });

  it("donne la raison du moteur à un groupe sans créneau, et écarte un groupe sans élève", () => {
    const groups = [
      { groupId: "Vide", name: "Vide", students: [] },
      {
        groupId: "Dimanche",
        name: "Dimanche",
        students: [student("Léa", [slot(7, "10:00", "12:00")])],
      },
    ];
    const result = proposeForGroups(input({ groups, memberships: memberships(groups) }));
    expect(result.placed).toEqual([]);
    expect(result.unplacedGroups).toEqual([
      { groupId: "Vide", reason: "no_students" },
      { groupId: "Dimanche", reason: "no_common_availability" },
    ]);
  });

  it("à contrainte égale, l'ordre alphabétique français départage les groupes", () => {
    const wednesday = [slot(3, "14:00", "15:00")];
    // Reçus « Zumba » d'abord ; en ordre binaire, « Élite » viendrait après « Zumba ».
    const groups = [
      { groupId: "z", name: "Zumba", students: [student("Tom", wednesday)] },
      { groupId: "e", name: "Élite", students: [student("Léa", wednesday)] },
    ];
    const result = proposeForGroups(
      input({
        groups,
        memberships: memberships(groups),
        courts: [{ id: "c1" }],
      }),
    );
    // Même nombre de créneaux possibles : « Élite » passe d'abord et prend le seul court.
    expect(result.placed.map((p) => p.groupId)).toEqual(["e"]);
    expect(result.unplacedGroups).toEqual([{ groupId: "z", reason: "instructors_busy" }]);
  });
});
