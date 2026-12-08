import { describe, expect, it } from "vitest";
import { isAvailableDuring, type WeeklySlot } from "./availability";
import {
  type CompositionInput,
  type CompositionLevel,
  type CompositionResult,
  type CompositionStudent,
  composedGroupName,
  composeGroups,
  UNPLACED_REASON_LABELS,
} from "./composition";

const slot = (weekday: number, startTime: string, endTime: string): WeeklySlot => ({
  weekday,
  startTime,
  endTime,
});
const h = (hours: number, minutes = 0) => hours * 60 + minutes;

const SEASON_START = "2026-09-01";
const WEEK = [1, 2, 3, 4, 5, 6].map((weekday) => slot(weekday, "09:00", "21:00"));

const LEVELS: CompositionLevel[] = [
  { id: "baby", label: "Baby tennis", minAge: 3, maxAge: 4 },
  { id: "mini", label: "Mini tennis", minAge: null, maxAge: null },
  { id: "init", label: "Initiation", minAge: null, maxAge: null },
];

/** Enfant de 10 ans en Mini tennis, 1h, sans plage ; `id` sert de nom. */
const kid = (id: string, patch: Partial<CompositionStudent> = {}): CompositionStudent => ({
  id,
  firstName: "Élève",
  lastName: id,
  levelId: "mini",
  paidMinutes: 60,
  category: null,
  birthDate: "2016-03-01",
  availabilities: [],
  ...patch,
});

/** Adulte (catégorie proposée d'après la date de naissance). */
const adult = (id: string, patch: Partial<CompositionStudent> = {}) =>
  kid(id, { birthDate: "1990-05-10", ...patch });

/** Un moniteur disponible du lundi au samedi, 9h–21h ; tailles 4 et 6. */
function input(students: CompositionStudent[], patch: Partial<CompositionInput> = {}) {
  return {
    students,
    levels: LEVELS,
    instructors: [{ id: "m1", availabilities: WEEK }],
    weekdays: [1, 2, 3, 4, 5, 6],
    dayStart: h(9),
    dayEnd: h(21),
    seasonStartDate: SEASON_START,
    groupSizes: { child: 4, adult: 6 },
    ...patch,
  } satisfies CompositionInput;
}

/** Résumé lisible : groupes (nom → identifiants) et non-placés (identifiant → raison). */
function summary(result: CompositionResult) {
  return {
    groups: result.groups.map((g) => ({
      name: g.name,
      members: g.members.map((m) => m.student.id),
    })),
    unplaced: result.unplaced.map((u) => ({ id: u.student.id, reason: u.reason })),
  };
}

const reasonOf = (result: CompositionResult, id: string) =>
  result.unplaced.find((u) => u.student.id === id)?.reason;

const wednesday = [slot(3, "14:00", "16:00")];

describe("composeGroups › paquets", () => {
  it("ne mêle jamais niveaux, durées ou catégories dans un même groupe", () => {
    const at = { availabilities: wednesday };
    const result = composeGroups(
      input([
        kid("Mini1", at),
        kid("Mini2", at),
        kid("Init1", { ...at, levelId: "init" }),
        kid("Init2", { ...at, levelId: "init" }),
        kid("Long1", { ...at, paidMinutes: 90 }),
        kid("Long2", { ...at, paidMinutes: 90 }),
        adult("Adulte1", at),
        // Catégorie renseignée : elle l'emporte sur la date de naissance.
        kid("Adulte2", { ...at, category: "adult" }),
      ]),
    );
    expect(summary(result)).toEqual({
      groups: [
        { name: "Mini tennis · mercredi 14:00", members: ["Mini1", "Mini2"] },
        { name: "Mini tennis · mercredi 14:00", members: ["Long1", "Long2"] },
        { name: "Mini tennis adultes · mercredi 14:00", members: ["Adulte1", "Adulte2"] },
        { name: "Initiation · mercredi 14:00", members: ["Init1", "Init2"] },
      ],
      unplaced: [],
    });
    expect(
      result.groups.map((g) => [
        g.levelId,
        g.category,
        g.durationMinutes,
        g.slot.end - g.slot.start,
      ]),
    ).toEqual([
      ["mini", "child", 60, 60],
      ["mini", "child", 90, 90],
      ["mini", "adult", 60, 60],
      ["init", "child", 60, 60],
    ]);
  });

  it("écarte l'élève hors de la tranche de son niveau ; une tranche vide n'écarte personne", () => {
    const result = composeGroups(
      input([
        kid("Trois", { levelId: "baby", birthDate: "2023-01-15" }),
        kid("Quatre", { levelId: "baby", birthDate: "2022-02-01" }),
        kid("Onze", { levelId: "baby", birthDate: "2015-06-01" }),
        // Mini tennis sans tranche : 6 ans et 15 ans restent ensemble.
        kid("Six", { birthDate: "2020-01-01" }),
        kid("Quinze", { birthDate: "2011-01-01" }),
      ]),
    );
    expect(reasonOf(result, "Onze")).toBe("out_of_age_range");
    expect(result.unplaced).toHaveLength(1);
    const baby = result.groups.find((g) => g.levelId === "baby");
    expect(baby?.members.map((m) => m.student.id)).toEqual(["Quatre", "Trois"]);
    expect([baby?.minAge, baby?.maxAge]).toEqual([3, 4]);
    const mini = result.groups.find((g) => g.levelId === "mini");
    expect(mini?.members.map((m) => m.student.id)).toEqual(["Quinze", "Six"]);
    expect([mini?.minAge, mini?.maxAge]).toEqual([null, null]);
  });
});

describe("composeGroups › créneau commun", () => {
  it("tient dans les plages de chaque membre et d'un moniteur actif", () => {
    const instructors = [{ id: "m1", availabilities: [slot(3, "15:00", "17:00")] }];
    const students = [
      kid("Léa", { availabilities: [slot(1, "17:00", "19:00"), slot(3, "14:00", "16:00")] }),
      kid("Tom", { availabilities: [slot(1, "18:00", "20:00"), slot(3, "15:00", "18:00")] }),
    ];
    const result = composeGroups(input(students, { instructors }));
    // Lundi 18:00 convient aux deux élèves, mais aucun moniteur n'y est.
    expect(result.groups).toHaveLength(1);
    const [group] = result.groups;
    expect(group?.slot).toEqual({ weekday: 3, start: h(15), end: h(16) });
    for (const { student } of group?.members ?? []) {
      expect(isAvailableDuring(student.availabilities, 3, h(15), h(16))).toBe(true);
    }
    expect(isAvailableDuring(instructors[0]?.availabilities ?? [], 3, h(15), h(16))).toBe(true);
  });

  it("sans moniteur disponible dans ses plages, la raison est « Aucun créneau possible »", () => {
    const instructors = [{ id: "m1", availabilities: [slot(2, "09:00", "12:00")] }];
    const result = composeGroups(
      input(
        [kid("Léa", { availabilities: wednesday }), kid("Tom", { availabilities: wednesday })],
        {
          instructors,
        },
      ),
    );
    expect(summary(result)).toEqual({
      groups: [],
      unplaced: [
        { id: "Léa", reason: "no_possible_slot" },
        { id: "Tom", reason: "no_possible_slot" },
      ],
    });
    // Sans aucun moniteur, même un élève sans plage n'a aucun créneau.
    const none = composeGroups(input([kid("Léa"), kid("Tom")], { instructors: [] }));
    expect(none.unplaced.map((u) => u.reason)).toEqual(["no_possible_slot", "no_possible_slot"]);
  });

  it("respecte la durée, les jours affichés, l'amplitude et le pas de 15 min", () => {
    const late = [slot(5, "19:40", "22:00"), slot(6, "08:00", "23:00")];
    const result = composeGroups(
      input([kid("Léa", { availabilities: late }), kid("Tom", { availabilities: late })], {
        weekdays: [5],
      }),
    );
    // Vendredi 19:45, premier début au pas de 15 min dans la plage ; samedi n'est pas affiché.
    expect(result.groups.map((g) => g.slot)).toEqual([
      { weekday: 5, start: h(19, 45), end: h(20, 45) },
    ]);
    // Après 20:00, le cours d'1h déborderait de l'amplitude (21:00).
    const tooLate = [slot(5, "20:10", "22:00")];
    const outside = composeGroups(
      input([kid("Léa", { availabilities: tooLate }), kid("Tom", { availabilities: tooLate })]),
    );
    expect(outside.unplaced.map((u) => u.reason)).toEqual(["no_possible_slot", "no_possible_slot"]);
  });
});

describe("composeGroups › taille visée", () => {
  const five = ["A", "B", "C", "D", "E"].map((id) => kid(id, { availabilities: wednesday }));

  it("5 enfants compatibles donnent un groupe de 4 et un « Seul élève restant »", () => {
    const result = composeGroups(input(five));
    expect(summary(result)).toEqual({
      groups: [{ name: "Mini tennis · mercredi 14:00", members: ["A", "B", "C", "D"] }],
      unplaced: [{ id: "E", reason: "last_remaining" }],
    });
    expect(result.groups[0]?.targetSize).toBe(4);
  });

  it("6 adultes compatibles donnent un groupe de 6", () => {
    const six = ["A", "B", "C", "D", "E", "F"].map((id) =>
      adult(id, { availabilities: wednesday }),
    );
    const result = composeGroups(input(six));
    expect(result.groups.map((g) => [g.members.length, g.targetSize])).toEqual([[6, 6]]);
    expect(result.unplaced).toEqual([]);
  });

  it("changer les tailles en entrée change les groupes", () => {
    const result = composeGroups(input(five, { groupSizes: { child: 5, adult: 6 } }));
    expect(result.groups.map((g) => [g.members.length, g.targetSize])).toEqual([[5, 5]]);
    const small = composeGroups(input(five, { groupSizes: { child: 2, adult: 6 } }));
    expect(small.groups.map((g) => g.members.length)).toEqual([2, 2]);
    expect(small.unplaced.map((u) => u.reason)).toEqual(["last_remaining"]);
  });

  it("vise au moins 2 élèves quand la taille de la saison est 1", () => {
    const three = five.slice(0, 3);
    const result = composeGroups(input(three, { groupSizes: { child: 1, adult: 1 } }));
    expect(result.groups.map((g) => [g.members.length, g.targetSize])).toEqual([[2, 2]]);
    expect(result.unplaced.map((u) => u.reason)).toEqual(["last_remaining"]);
    const free = composeGroups(
      input(
        ["A", "B", "C"].map((id) => kid(id)),
        {
          groupSizes: { child: 1, adult: 1 },
        },
      ),
    );
    expect(free.groups.map((g) => [g.members.length, g.targetSize])).toEqual([[2, 2]]);
  });

  it("forme un groupe dès 2 élèves ; un élève seul n'est pas placé", () => {
    const pair = composeGroups(input(five.slice(0, 2)));
    expect(pair.groups.map((g) => [g.members.length, g.targetSize])).toEqual([[2, 4]]);
    const alone = composeGroups(input(five.slice(0, 1)));
    expect(summary(alone)).toEqual({
      groups: [],
      unplaced: [{ id: "A", reason: "no_compatible_student" }],
    });
  });
});

describe("composeGroups › ordre de choix et départages", () => {
  const monday = slot(1, "17:00", "18:00");
  const tuesday = slot(2, "17:00", "18:00");

  it("à densité égale, le groupe d'âges les plus proches l'emporte", () => {
    const both = { availabilities: [monday, tuesday] };
    const result = composeGroups(
      input([
        kid("X1", both),
        kid("X2", both),
        kid("X3", both),
        // Lundi réunirait un écart de 4 ans ; mardi, des élèves du même âge.
        kid("Jeune", { availabilities: [monday], birthDate: "2020-03-01" }),
        kid("Pareil", { availabilities: [tuesday], birthDate: "2016-04-01" }),
      ]),
    );
    expect(summary(result)).toEqual({
      groups: [{ name: "Mini tennis · mardi 17:00", members: ["Pareil", "X1", "X2", "X3"] }],
      unplaced: [{ id: "Jeune", reason: "last_remaining" }],
    });
  });

  it("puis le mercredi ou le samedi pour des enfants, le soir pour des adultes", () => {
    const tuesdayOrWednesday = { availabilities: [tuesday, slot(3, "17:00", "18:00")] };
    const children = composeGroups(
      input(["A", "B", "C", "D"].map((id) => kid(id, tuesdayOrWednesday))),
    );
    expect(children.groups.map((g) => g.name)).toEqual(["Mini tennis · mercredi 17:00"]);
    const evening = { availabilities: [slot(1, "17:00", "19:00")] };
    const adults = composeGroups(input(["A", "B"].map((id) => adult(id, evening))));
    expect(adults.groups.map((g) => g.name)).toEqual(["Mini tennis adultes · lundi 18:00"]);
    // Sans priorité, le plus tôt dans la semaine.
    const flat = composeGroups(
      input(["A", "B"].map((id) => adult(id, { availabilities: [monday, tuesday] }))),
    );
    expect(flat.groups.map((g) => g.name)).toEqual(["Mini tennis adultes · lundi 17:00"]);
  });

  it("un élève qui n'a qu'un créneau possible est placé avant un élève souple", () => {
    const both = { availabilities: [monday, tuesday] };
    const result = composeGroups(
      input([
        kid("Alix", both),
        kid("Bela", both),
        kid("Cyan", both),
        kid("Dina", both),
        // Seul le mardi lui convient, et l'ordre alphabétique la mettrait en dernier.
        kid("Zola", { availabilities: [tuesday] }),
      ]),
    );
    expect(summary(result)).toEqual({
      groups: [{ name: "Mini tennis · mardi 17:00", members: ["Alix", "Bela", "Cyan", "Zola"] }],
      unplaced: [{ id: "Dina", reason: "last_remaining" }],
    });
  });

  it("sur un créneau trop demandé, retient les âges les plus proches", () => {
    const result = composeGroups(
      input([
        // L'aînée viendrait en premier par âge comme par ordre alphabétique.
        kid("Aînée", { availabilities: wednesday, birthDate: "2012-01-01" }),
        ...["B", "C", "D", "E"].map((id) => kid(id, { availabilities: wednesday })),
      ]),
    );
    expect(summary(result)).toEqual({
      groups: [{ name: "Mini tennis · mercredi 14:00", members: ["B", "C", "D", "E"] }],
      unplaced: [{ id: "Aînée", reason: "last_remaining" }],
    });
  });

  it("ignore une date de naissance inconnue dans l'écart d'âge", () => {
    const result = composeGroups(
      input([
        kid("Aînée", { availabilities: wednesday, birthDate: "2012-01-01" }),
        ...["B", "C", "D"].map((id) => kid(id, { availabilities: wednesday })),
        // Catégorie renseignée, niveau sans tranche : la date peut manquer.
        kid("Inconnue", { availabilities: wednesday, birthDate: null, category: "child" }),
      ]),
    );
    // Sans date, elle n'agrandit pas l'écart : elle passe avant l'aînée de 4 ans.
    expect(summary(result)).toEqual({
      groups: [{ name: "Mini tennis · mercredi 14:00", members: ["B", "C", "D", "Inconnue"] }],
      unplaced: [{ id: "Aînée", reason: "last_remaining" }],
    });
  });

  it("retient d'abord les dates inconnues, puis les dates connues les plus proches", () => {
    const at = { availabilities: wednesday };
    const unknown = { ...at, birthDate: null, category: "child" as const };
    const result = composeGroups(
      input([
        kid("Né2012", { ...at, birthDate: "2012-01-01" }),
        kid("Né2013", { ...at, birthDate: "2013-01-01" }),
        kid("Né2020", { ...at, birthDate: "2020-01-01" }),
        kid("U1", unknown),
        kid("U2", unknown),
      ]),
    );
    // Les deux sans date n'agrandissent pas l'écart : 2012 et 2013 les complètent.
    expect(summary(result)).toEqual({
      groups: [{ name: "Mini tennis · mercredi 14:00", members: ["Né2012", "Né2013", "U1", "U2"] }],
      unplaced: [{ id: "Né2020", reason: "last_remaining" }],
    });
  });

  it("remplit d'abord le créneau qui réunit le plus d'élèves", () => {
    const result = composeGroups(
      input([
        kid("A", { availabilities: [monday] }),
        kid("B", { availabilities: [monday, tuesday] }),
        kid("C", { availabilities: [tuesday] }),
        kid("D", { availabilities: [tuesday] }),
      ]),
    );
    // Mardi réunit trois élèves, lundi deux : A reste seul.
    expect(summary(result)).toEqual({
      groups: [{ name: "Mini tennis · mardi 17:00", members: ["B", "C", "D"] }],
      unplaced: [{ id: "A", reason: "last_remaining" }],
    });
  });

  it("préfère l'effectif à la contrainte des élèves", () => {
    const thursday = slot(4, "17:00", "18:00");
    const result = composeGroups(
      input([
        kid("A", { availabilities: [monday] }),
        kid("B", { availabilities: [monday, tuesday] }),
        kid("C", { availabilities: [tuesday, thursday] }),
        kid("D", { availabilities: [tuesday, thursday] }),
      ]),
    );
    // Lundi servirait A, le plus contraint, mais mardi réunit trois élèves.
    expect(summary(result)).toEqual({
      groups: [{ name: "Mini tennis · mardi 17:00", members: ["B", "C", "D"] }],
      unplaced: [{ id: "A", reason: "last_remaining" }],
    });
  });
});

describe("composeGroups › élèves sans plage", () => {
  const monday = [slot(1, "17:00", "18:00")];
  const tuesday = [slot(2, "17:00", "18:00")];

  it("complètent les groupes incomplets, signalés, sans détourner le choix du créneau", () => {
    const result = composeGroups(
      input([
        kid("A", { availabilities: tuesday }),
        kid("B", { availabilities: tuesday }),
        kid("C", { availabilities: monday }),
        kid("D", { availabilities: monday }),
        kid("Libre1"),
        kid("Libre2"),
      ]),
    );
    expect(result.groups.map((g) => g.name)).toEqual([
      "Mini tennis · lundi 17:00",
      "Mini tennis · mardi 17:00",
    ]);
    // Un élève sans plage dans chaque groupe incomplet, signalé.
    for (const group of result.groups) {
      expect(group.members.filter((m) => m.noAvailabilities)).toHaveLength(1);
      expect(group.members).toHaveLength(3);
    }
    expect(
      result.groups.flatMap((g) =>
        g.members.filter((m) => !m.noAvailabilities).map((m) => m.student.id),
      ),
    ).toEqual(["C", "D", "A", "B"]);
    expect(result.unplaced).toEqual([]);
  });

  it("accompagnent un élève resté seul sur son créneau", () => {
    const result = composeGroups(input([kid("A", { availabilities: tuesday }), kid("Libre")]));
    expect(summary(result).groups).toEqual([
      { name: "Mini tennis · mardi 17:00", members: ["A", "Libre"] },
    ]);
    expect(result.groups[0]?.members.map((m) => m.noAvailabilities)).toEqual([false, true]);
  });

  it("vont d'abord, un chacun, aux élèves restés seuls, puis complètent", () => {
    const result = composeGroups(
      input([
        kid("P1", { availabilities: monday }),
        kid("P2", { availabilities: tuesday }),
        kid("F1", { birthDate: "2016-03-02" }),
        kid("F2", { birthDate: "2016-03-03" }),
        kid("F3", { birthDate: "2016-03-04" }),
      ]),
    );
    expect(summary(result)).toEqual({
      groups: [
        { name: "Mini tennis · lundi 17:00", members: ["F1", "F3", "P1"] },
        { name: "Mini tennis · mardi 17:00", members: ["F2", "P2"] },
      ],
      unplaced: [],
    });
  });

  it("donnent à un élève resté seul le plus proche en âge, une date inconnue comptant pour proche", () => {
    const result = composeGroups(
      input([
        kid("A", { availabilities: monday, birthDate: "2010-01-01" }),
        kid("B", { availabilities: tuesday, birthDate: "2016-01-01" }),
        kid("F1", { birthDate: null, category: "child" }),
        kid("F2", { birthDate: "2016-01-01" }),
      ]),
    );
    expect(summary(result)).toEqual({
      groups: [
        { name: "Mini tennis · lundi 17:00", members: ["A", "F1"] },
        { name: "Mini tennis · mardi 17:00", members: ["B", "F2"] },
      ],
      unplaced: [],
    });
  });

  it("forment entre eux des groupes au créneau prioritaire le plus tôt", () => {
    const children = composeGroups(input(["A", "B", "C", "D", "E"].map((id) => kid(id))));
    expect(summary(children)).toEqual({
      groups: [{ name: "Mini tennis · mercredi 09:00", members: ["A", "B", "C", "D"] }],
      unplaced: [{ id: "E", reason: "last_remaining" }],
    });
    expect(children.groups[0]?.members.every((m) => m.noAvailabilities)).toBe(true);
    const adults = composeGroups(input(["A", "B"].map((id) => adult(id))));
    expect(adults.groups.map((g) => g.name)).toEqual(["Mini tennis adultes · lundi 18:00"]);
  });
});

describe("composeGroups › raisons", () => {
  it("donne chacune des six raisons sur un cas minimal", () => {
    const result = composeGroups(
      input([
        kid("SansNiveau", { levelId: null }),
        kid("SansDuree", { paidMinutes: null }),
        kid("SansCategorie", { birthDate: null }),
        kid("SansNaissance", { levelId: "baby", birthDate: null, category: "child" }),
        kid("HorsTranche", { levelId: "baby" }),
        // Plage plus courte que le cours.
        kid("TropCourt", { availabilities: [slot(3, "14:00", "14:45")] }),
        kid("Unique", { levelId: "init" }),
        kid("Lundi", { paidMinutes: 90, availabilities: [slot(1, "17:00", "18:30")] }),
        kid("Mardi", { paidMinutes: 90, availabilities: [slot(2, "17:00", "18:30")] }),
        ...["A", "B", "C", "D", "E"].map((id) => kid(id, { availabilities: wednesday })),
      ]),
    );
    expect(summary(result).unplaced).toEqual([
      { id: "E", reason: "last_remaining" },
      { id: "HorsTranche", reason: "out_of_age_range" },
      { id: "Lundi", reason: "no_common_slot" },
      { id: "Mardi", reason: "no_common_slot" },
      { id: "SansCategorie", reason: "missing_category" },
      { id: "SansDuree", reason: "missing_duration" },
      { id: "SansNaissance", reason: "missing_birth_date" },
      { id: "SansNiveau", reason: "missing_level" },
      { id: "TropCourt", reason: "no_possible_slot" },
      { id: "Unique", reason: "no_compatible_student" },
    ]);
  });

  it("garde la première raison qui s'applique quand plusieurs s'appliquent", () => {
    const never = { availabilities: [slot(3, "14:00", "14:30")] };
    const result = composeGroups(
      input([
        kid("NiveauEtDuree", { levelId: null, paidMinutes: null, birthDate: null }),
        kid("DureeEtCategorie", { paidMinutes: null, birthDate: null }),
        kid("CategorieEtNaissance", { levelId: "baby", birthDate: null }),
        kid("TrancheEtCreneau", { ...never, levelId: "baby" }),
        // Seul de son paquet et sans créneau : « Aucun créneau possible » d'abord.
        kid("CreneauEtSeul", { ...never, levelId: "init" }),
      ]),
    );
    expect(summary(result).unplaced).toEqual([
      { id: "CategorieEtNaissance", reason: "missing_category" },
      { id: "CreneauEtSeul", reason: "no_possible_slot" },
      { id: "DureeEtCategorie", reason: "missing_duration" },
      { id: "NiveauEtDuree", reason: "missing_level" },
      { id: "TrancheEtCreneau", reason: "out_of_age_range" },
    ]);
  });

  it("compte un niveau absent de la liste comme « Niveau non renseigné »", () => {
    const result = composeGroups(
      input([kid("Perdu", { levelId: "supprime" }), kid("Connu"), kid("Autre")]),
    );
    expect(summary(result).unplaced).toEqual([{ id: "Perdu", reason: "missing_level" }]);
  });

  it("ne compte pas comme compatible un élève sans créneau possible", () => {
    const result = composeGroups(
      input([
        kid("Seul", { availabilities: wednesday }),
        kid("Jamais", { availabilities: [slot(3, "14:00", "14:30")] }),
      ]),
    );
    expect(summary(result).unplaced).toEqual([
      { id: "Jamais", reason: "no_possible_slot" },
      { id: "Seul", reason: "no_compatible_student" },
    ]);
  });

  it("libelle les raisons comme la spec", () => {
    expect(Object.values(UNPLACED_REASON_LABELS)).toEqual([
      "Niveau non renseigné",
      "Durée payée non renseignée",
      "Catégorie non renseignée",
      "Date de naissance non renseignée",
      "Âge hors de la tranche du niveau",
      "Aucun créneau possible",
      "Aucun autre élève compatible",
      "Aucun créneau commun avec des élèves compatibles",
      "Seul élève restant",
    ]);
  });
});

describe("composeGroups › noms proposés", () => {
  it("nomme le groupe d'après le niveau, « adultes » et le créneau", () => {
    expect(composedGroupName("Mini tennis", "child", { weekday: 3, start: h(14) })).toBe(
      "Mini tennis · mercredi 14:00",
    );
    expect(composedGroupName("Initiation", "adult", { weekday: 2, start: h(19) })).toBe(
      "Initiation adultes · mardi 19:00",
    );
  });
});

describe("composeGroups › déterminisme", () => {
  it("rend la même sortie quel que soit l'ordre des élèves en entrée", () => {
    const profiles = [
      [],
      [slot(1, "17:00", "19:00")],
      [slot(3, "14:00", "18:00")],
      [slot(2, "17:00", "18:30"), slot(6, "09:00", "12:00")],
    ];
    const students = Array.from({ length: 40 }, (_, i) =>
      kid(`E${String(i).padStart(2, "0")}`, {
        // Homonymes : départagés par l'identifiant.
        lastName: i % 7 === 0 ? "Martin" : `Nom${i % 13}`,
        firstName: i % 7 === 0 ? "Léa" : `Prénom${i}`,
        levelId: i % 5 === 0 ? "init" : "mini",
        paidMinutes: i % 3 === 0 ? 90 : 60,
        birthDate:
          i % 4 === 0 ? `19${80 + (i % 15)}-01-01` : `20${10 + (i % 8)}-0${1 + (i % 9)}-15`,
        availabilities: profiles[i % profiles.length] ?? [],
      }),
    );
    const reference = composeGroups(input(students));
    expect(reference.groups.length).toBeGreaterThan(3);
    // Chaque élève une seule fois : dans un seul groupe, ou non placé.
    const seen = [
      ...reference.groups.flatMap((g) => g.members.map((m) => m.student.id)),
      ...reference.unplaced.map((u) => u.student.id),
    ].sort();
    expect(seen).toEqual(students.map((s) => s.id).sort());
    const reversed = [...students].reverse();
    const shuffled = students.map(
      (_, i) => students[(i * 17) % students.length] as CompositionStudent,
    );
    expect(new Set(shuffled).size).toBe(students.length);
    expect(composeGroups(input(reversed))).toEqual(reference);
    expect(composeGroups(input(shuffled))).toEqual(reference);
  });
});
