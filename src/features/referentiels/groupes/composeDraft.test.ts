import { describe, expect, it } from "vitest";
import {
  type CompositionInput,
  type CompositionStudent,
  composeGroups,
} from "@/domain/composition";
import {
  composedGroupInputs,
  createdMessage,
  createLabel,
  describeGroupLine,
  describeProposal,
  describeSize,
  describeWithoutGroup,
  distinctNames,
  draftFromResult,
  groupsToCreate,
  moveStudent,
  moveTargets,
  NOT_PLACED,
  nameErrors,
  renameGroup,
  toggleGroup,
} from "./composeDraft";

const wednesday = [{ weekday: 3, startTime: "14:00", endTime: "16:00" }];
const tuesdayEvening = [{ weekday: 2, startTime: "19:00", endTime: "21:00" }];

const student = (
  firstName: string,
  patch: Partial<CompositionStudent> = {},
): CompositionStudent => ({
  id: firstName.toLowerCase(),
  firstName,
  lastName: "Test",
  levelId: "mini",
  paidMinutes: 60,
  category: "child",
  birthDate: "2018-03-01",
  availabilities: wednesday,
  ...patch,
});

const adult = (firstName: string, patch: Partial<CompositionStudent> = {}) =>
  student(firstName, {
    levelId: "init",
    paidMinutes: 90,
    category: "adult",
    birthDate: "1990-05-10",
    availabilities: tuesdayEvening,
    ...patch,
  });

/**
 * 4 enfants en Mini tennis (6–9 ans) le mercredi, 3 adultes en Initiation le
 * mardi soir et un adulte sans plage, un élève sans niveau.
 */
const input: CompositionInput = {
  students: [
    student("Léa"),
    student("Tom"),
    student("Zoé"),
    student("Noé"),
    adult("Anne"),
    adult("Paul"),
    adult("Rémi"),
    adult("Éric", { availabilities: [] }),
    student("Inès", { levelId: null }),
  ],
  levels: [
    { id: "mini", label: "Mini tennis", minAge: 6, maxAge: 9 },
    { id: "init", label: "Initiation", minAge: null, maxAge: null },
  ],
  instructors: [
    {
      id: "julie",
      availabilities: [
        { weekday: 2, startTime: "18:00", endTime: "22:00" },
        { weekday: 3, startTime: "13:00", endTime: "17:00" },
      ],
    },
  ],
  weekdays: [1, 2, 3, 4, 5, 6],
  dayStart: 8 * 60,
  dayEnd: 22 * 60,
  seasonStartDate: "2026-09-01",
  groupSizes: { child: 4, adult: 4 },
};

const view = () => draftFromResult(composeGroups(input), input);

describe("proposition de la fenêtre « Composer les groupes »", () => {
  it("reprend les groupes du moteur, cochés, avec leurs membres, et les non-placés avec leur raison", () => {
    const { draft, students } = view();
    expect(draft.groups.map((g) => ({ name: g.name, members: g.members, kept: g.kept }))).toEqual([
      { name: "Mini tennis · mercredi 14:00", members: ["léa", "noé", "tom", "zoé"], kept: true },
      {
        name: "Initiation adultes · mardi 19:00",
        members: ["anne", "éric", "paul", "rémi"],
        kept: true,
      },
    ]);
    expect(draft.unplaced).toEqual([{ studentId: "inès", reason: "missing_level" }]);
    expect(students.get("léa")).toEqual({
      id: "léa",
      name: "Léa Test",
      age: 8,
      noAvailabilities: false,
    });
    expect(students.get("éric")?.noAvailabilities).toBe(true);
    expect(students.get("anne")?.age).toBe(36);
  });

  it("décrit la carte : niveau, tranche, durée, créneau commun, puis le nombre d'élèves", () => {
    const [mini, adults] = view().draft.groups;
    expect(mini && describeGroupLine(mini)).toBe(
      "Mini tennis · 6–9 ans · 1h · créneau commun mercredi 14:00–15:00",
    );
    expect(adults && describeGroupLine(adults)).toBe(
      "Initiation · Tous âges · 1h30 · créneau commun mardi 19:00–20:30",
    );
    expect(describeSize({ members: ["a", "b", "c", "d"], targetSize: 4 })).toEqual({
      state: "full",
      text: "4 / 4",
    });
    expect(describeSize({ members: ["a", "b"], targetSize: 4 })).toEqual({
      state: "incomplete",
      text: "Incomplet : 2 / 4",
    });
    expect(describeSize({ members: ["a", "b", "c", "d", "e"], targetSize: 4 })).toEqual({
      state: "over",
      text: "5 / 4 · trop plein",
    });
  });

  it("résume la proposition et compte les groupes à créer", () => {
    const { draft } = view();
    expect(describeProposal(draft)).toBe(
      "2 groupes proposés pour 8 élèves sans groupe · 1 non placé",
    );
    expect(createLabel(draft)).toBe("Créer 2 groupes");

    const one = toggleGroup(draft, "g2");
    // Les élèves du groupe décoché sont comptés à part : ils restent sans groupe.
    expect(describeProposal(one)).toBe(
      "1 groupe proposé pour 4 élèves sans groupe · 4 élèves non retenus · 1 non placé",
    );
    expect(createLabel(one)).toBe("Créer 1 groupe");
    expect(createLabel(toggleGroup(one, "g2"))).toBe("Créer 2 groupes");

    const none = toggleGroup(one, "g1");
    expect(describeProposal(none)).toBe(
      "Aucun groupe proposé · 8 élèves non retenus · 1 non placé",
    );
    // Singuliers : un groupe décoché d'un seul élève.
    let single = draft;
    for (const id of ["noé", "tom", "zoé", "inès"]) single = moveStudent(single, id, "g2");
    expect(describeProposal(toggleGroup(single, "g1"))).toBe(
      "1 groupe proposé pour 8 élèves sans groupe · 1 élève non retenu",
    );
    expect(groupsToCreate(none)).toEqual([]);
    expect(createLabel(none)).toBe("Créer 0 groupe");

    const placed = moveStudent(draft, "inès", "g1");
    expect(describeProposal(placed)).toBe("2 groupes proposés pour 9 élèves sans groupe");
    expect(createdMessage(5)).toBe("5 groupes créés");
    expect(createdMessage(1)).toBe("1 groupe créé");
  });

  it("déplace un élève d'un groupe à l'autre, vers les non-placés et depuis eux", () => {
    const { draft } = view();
    const moved = moveStudent(draft, "léa", "g2");
    expect(moved.groups.map((g) => g.members)).toEqual([
      ["noé", "tom", "zoé"],
      ["anne", "éric", "paul", "rémi", "léa"],
    ]);
    expect(moved.groups.map((g) => describeSize(g).text)).toEqual([
      "Incomplet : 3 / 4",
      "5 / 4 · trop plein",
    ]);

    const removed = moveStudent(moved, "tom", NOT_PLACED);
    expect(removed.groups[0]?.members).toEqual(["noé", "zoé"]);
    expect(removed.unplaced).toEqual([
      { studentId: "inès", reason: "missing_level" },
      { studentId: "tom", reason: "manual" },
    ]);

    const placed = moveStudent(removed, "inès", "g1");
    expect(placed.groups[0]?.members).toEqual(["noé", "zoé", "inès"]);
    expect(placed.unplaced).toEqual([{ studentId: "tom", reason: "manual" }]);
    // La proposition d'origine n'est pas modifiée.
    expect(draft.groups[0]?.members).toEqual(["léa", "noé", "tom", "zoé"]);
  });

  it("propose comme destinations les autres groupes et « Non placé »", () => {
    const { draft } = view();
    expect(moveTargets(draft, "g1")).toEqual([
      { value: "g2", label: "Initiation adultes · mardi 19:00 (4 / 4)" },
      { value: NOT_PLACED, label: "Non placé" },
    ]);
    expect(moveTargets(draft, NOT_PLACED).map((t) => t.value)).toEqual(["g1", "g2"]);
  });

  it("ne crée pas un groupe décoché ou vidé", () => {
    let { draft } = view();
    for (const id of ["anne", "paul", "rémi", "éric"]) draft = moveStudent(draft, id, "g1");
    expect(groupsToCreate(draft).map((g) => g.key)).toEqual(["g1"]);
    expect(createLabel(draft)).toBe("Créer 1 groupe");
  });

  it("écrit chaque groupe avec son niveau, ses membres, la taille visée en maximum et la tranche du niveau", () => {
    const draft = renameGroup(moveStudent(view().draft, "inès", "g1"), "g1", "  Mini mercredi ");
    expect(composedGroupInputs(toggleGroup(draft, "g2"))).toEqual([
      {
        name: "Mini mercredi",
        levelId: "mini",
        minAge: 6,
        maxAge: 9,
        maxSize: 4,
        studentIds: ["léa", "noé", "tom", "zoé", "inès"],
      },
    ]);
  });

  it("refuse un nom vide ou porté par un autre groupe à créer", () => {
    const { draft } = view();
    expect(nameErrors(draft)).toEqual(new Map());
    expect(nameErrors(renameGroup(draft, "g1", "  "))).toEqual(
      new Map([["g1", "Le nom du groupe est obligatoire."]]),
    );
    const twins = renameGroup(draft, "g2", "mini tennis · Mercredi 14:00 ");
    expect([...nameErrors(twins).keys()]).toEqual(["g1", "g2"]);
    expect(nameErrors(twins).get("g2")).toBe(
      "Deux groupes portent le nom « mini tennis · Mercredi 14:00 » : renommez l'un d'eux.",
    );
    // Un groupe qui ne sera pas créé n'entre pas en compte.
    expect(nameErrors(toggleGroup(twins, "g2"))).toEqual(new Map());
    // Un nom déjà porté par un groupe de la saison est refusé aussi, casse ignorée.
    const existing = ["Galaxie", "Mini mercredi"];
    expect(nameErrors(draft, existing)).toEqual(new Map());
    expect(nameErrors(renameGroup(draft, "g1", "mini Mercredi"), existing)).toEqual(
      new Map([
        ["g1", "Un groupe de la saison s'appelle déjà « mini Mercredi » : renommez celui-ci."],
      ]),
    );
    expect(view().existingNames).toEqual([]);
  });

  it("annonce les élèves sans groupe de l'encart, au singulier comme au pluriel", () => {
    expect(describeWithoutGroup(9)).toBe("9 élèves sans groupe");
    expect(describeWithoutGroup(1)).toBe("1 élève sans groupe");
  });

  it("donne des noms distincts aux groupes proposés, et différents des groupes existants", () => {
    expect(distinctNames(["A · lundi 10:00", "A · lundi 10:00", "B"], [])).toEqual([
      "A · lundi 10:00",
      "A · lundi 10:00 (2)",
      "B",
    ]);
    expect(distinctNames(["A", "A"], ["a", "A (2)"])).toEqual(["A (3)", "A (4)"]);

    // Deux groupes de 4 au même créneau : le second reçoit « (2) ».
    const crowded: CompositionInput = {
      ...input,
      students: ["Ana", "Bob", "Cléa", "Dan", "Eva", "Fred", "Gina", "Hugo"].map((n) => student(n)),
    };
    const names = draftFromResult(composeGroups(crowded), crowded, [
      "Mini tennis · mercredi 14:00",
    ]).draft.groups.map((g) => g.name);
    expect(names).toEqual(["Mini tennis · mercredi 14:00 (2)", "Mini tennis · mercredi 14:00 (3)"]);
  });
});
