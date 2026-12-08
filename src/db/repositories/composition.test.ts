import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { StudentInput } from "@/domain/validation";
import { openTestDatabase } from "@/test/database";
import { seedSeason } from "@/test/fixtures";
import type { AppDatabase, Db } from "..";
import type { Season } from "../schema";
import {
  type ComposedGroupInput,
  CompositionOutdatedError,
  countStudentsWithoutGroup,
  createComposedGroups,
  loadCompositionInput,
} from "./composition";
import {
  addGroupMember,
  createGroup,
  listGroupMembers,
  listGroups,
  listMemberships,
} from "./groups";
import { createInstructor, replaceAvailabilities, setInstructorActive } from "./instructors";
import { createLevel, setLevelActive } from "./levels";
import { createStudent, deleteStudent } from "./students";

const student = (firstName: string, extra: Partial<StudentInput> = {}): StudentInput => ({
  lastName: "Test",
  firstName,
  phone: "06 00 00 00 00",
  birthDate: null,
  levelId: null,
  fftRanking: null,
  email: null,
  guardianName: null,
  guardianPhone: null,
  category: null,
  paidMinutes: null,
  ...extra,
});

describe("composition des groupes : données", () => {
  let database: AppDatabase;
  let db: Db;
  let season: Season;

  beforeEach(async () => {
    database = await openTestDatabase();
    db = database.db;
    season = await seedSeason(db);
  });
  afterEach(async () => {
    await database.driver.close();
  });

  /** Huit élèves sans groupe, de Ana à Hugo. */
  async function eightStudents(): Promise<string[]> {
    const ids: string[] = [];
    for (const name of ["Ana", "Bob", "Cléa", "Dan", "Eva", "Fred", "Gina", "Hugo"]) {
      ids.push(await createStudent(db, season.id, student(name)));
    }
    return ids;
  }

  it("crée 2 groupes de 4 en inscrivant les 8 élèves, avec maximum et tranche", async () => {
    const ids = await eightStudents();
    const levelId = await createLevel(db, {
      label: "Galaxie",
      minAge: 6,
      maxAge: 8,
      active: true,
    });
    const groups: ComposedGroupInput[] = [
      {
        name: "Galaxie · mercredi 14:00",
        levelId,
        minAge: 6,
        maxAge: 8,
        maxSize: 4,
        studentIds: ids.slice(0, 4),
      },
      {
        name: "Galaxie · samedi 10:00",
        levelId,
        minAge: 6,
        maxAge: 8,
        maxSize: 4,
        studentIds: ids.slice(4),
      },
    ];
    expect(await countStudentsWithoutGroup(db, season.id)).toBe(8);

    const created = await createComposedGroups(db, season.id, groups);

    const listed = await listGroups(db, season.id);
    expect(
      listed.map((g) => ({
        id: g.id,
        name: g.name,
        levelId: g.levelId,
        minAge: g.minAge,
        maxAge: g.maxAge,
        maxSize: g.maxSize,
        active: g.active,
        memberCount: g.memberCount,
      })),
    ).toEqual([
      {
        id: created[0],
        name: "Galaxie · mercredi 14:00",
        levelId,
        minAge: 6,
        maxAge: 8,
        maxSize: 4,
        active: true,
        memberCount: 4,
      },
      {
        id: created[1],
        name: "Galaxie · samedi 10:00",
        levelId,
        minAge: 6,
        maxAge: 8,
        maxSize: 4,
        active: true,
        memberCount: 4,
      },
    ]);
    expect((await listGroupMembers(db, created[0] as string)).map((s) => s.firstName)).toEqual([
      "Ana",
      "Bob",
      "Cléa",
      "Dan",
    ]);
    expect((await listGroupMembers(db, created[1] as string)).map((s) => s.firstName)).toEqual([
      "Eva",
      "Fred",
      "Gina",
      "Hugo",
    ]);
    expect(await countStudentsWithoutGroup(db, season.id)).toBe(0);
  });

  it("n'écrit rien si le deuxième groupe échoue", async () => {
    const ids = await eightStudents();
    const valid = {
      name: "Premier",
      levelId: null,
      minAge: null,
      maxAge: null,
      maxSize: 4,
      studentIds: ids.slice(0, 4),
    };
    // Tranche inversée : refusée par le contrôle de la table, après le premier groupe.
    const invalid = { ...valid, name: "Second", minAge: 9, maxAge: 6, studentIds: ids.slice(4) };

    await expect(createComposedGroups(db, season.id, [valid, invalid])).rejects.toThrow();

    expect(await listGroups(db, season.id)).toEqual([]);
    expect(await listMemberships(db, season.id)).toEqual([]);
    expect(await countStudentsWithoutGroup(db, season.id)).toBe(8);
  });

  it("n'écrit rien si un élève a été inscrit dans un groupe ou supprimé depuis la proposition", async () => {
    const ids = await eightStudents();
    const proposed = (studentIds: readonly string[]): ComposedGroupInput[] => [
      { name: "A", levelId: null, minAge: null, maxAge: null, maxSize: 4, studentIds },
    ];
    // Dan est inscrit ailleurs entre la lecture et la création (autre fenêtre, autre instance).
    const other = await createGroup(db, season.id, {
      name: "Formé à la main",
      levelId: null,
      minAge: null,
      maxAge: null,
      maxSize: null,
      active: true,
    });
    await addGroupMember(db, other, ids[3] as string);

    const outdated = createComposedGroups(db, season.id, proposed(ids.slice(0, 4)));
    await expect(outdated).rejects.toBeInstanceOf(CompositionOutdatedError);
    await expect(outdated).rejects.toThrow(
      "1 élève a été inscrit dans un groupe ou supprimé depuis la proposition. Fermez la fenêtre et composez de nouveau.",
    );
    expect((await listGroups(db, season.id)).map((g) => g.name)).toEqual(["Formé à la main"]);
    expect(await listMemberships(db, season.id)).toEqual([{ groupId: other, studentId: ids[3] }]);

    // Eva et Fred sont supprimés : même refus, rien d'écrit.
    await deleteStudent(db, ids[4] as string);
    await deleteStudent(db, ids[5] as string);
    await expect(createComposedGroups(db, season.id, proposed(ids.slice(4)))).rejects.toThrow(
      "2 élèves ont été inscrits dans un groupe ou supprimés depuis la proposition.",
    );
    expect(await listGroups(db, season.id)).toHaveLength(1);
    expect(await listMemberships(db, season.id)).toHaveLength(1);

    // Les élèves encore sans groupe sont bien inscrits.
    await createComposedGroups(db, season.id, proposed([ids[0], ids[1]] as string[]));
    expect(await listMemberships(db, season.id)).toHaveLength(3);
  });

  it("lit les élèves sans groupe et leurs plages, les niveaux, les moniteurs actifs et les réglages de la saison", async () => {
    const levelId = await createLevel(db, {
      label: "Ancien niveau",
      minAge: 3,
      maxAge: null,
      active: true,
    });
    await setLevelActive(db, levelId, false);
    const lea = await createStudent(
      db,
      season.id,
      student("Léa", {
        levelId,
        birthDate: "2018-04-02",
        category: "child",
        paidMinutes: 90,
      }),
      [],
      [{ weekday: 3, startTime: "14:00", endTime: "16:00" }],
    );
    await createStudent(db, season.id, student("Tom"));
    const groupId = await createGroup(db, season.id, {
      name: "Déjà formé",
      levelId: null,
      minAge: null,
      maxAge: null,
      maxSize: null,
      active: true,
    });
    await createStudent(db, season.id, student("Zoé"), [groupId]);
    const julie = await createInstructor(db, season.id, {
      firstName: "Julie",
      lastName: "Martin",
      phone: null,
      email: null,
      active: true,
    });
    await replaceAvailabilities(db, julie, [{ weekday: 3, startTime: "09:00", endTime: "18:00" }]);
    const marc = await createInstructor(db, season.id, {
      firstName: "Marc",
      lastName: "Leroy",
      phone: null,
      email: null,
      active: true,
    });
    await setInstructorActive(db, marc, false);

    const input = await loadCompositionInput(db, season.id);

    expect(input.students.map((s) => s.firstName)).toEqual(["Léa", "Tom"]);
    expect(input.students[0]).toEqual({
      id: lea,
      firstName: "Léa",
      lastName: "Test",
      levelId,
      paidMinutes: 90,
      category: "child",
      birthDate: "2018-04-02",
      availabilities: [{ weekday: 3, startTime: "14:00", endTime: "16:00" }],
    });
    expect(input.students[1]?.availabilities).toEqual([]);
    // Niveaux archivés compris, dans l'ordre du référentiel (les 5 du club, puis le nouveau).
    expect(input.levels.map((l) => l.label)).toEqual([
      "Baby tennis",
      "Mini tennis",
      "Initiation",
      "Perfectionnement",
      "Entraînement",
      "Ancien niveau",
    ]);
    expect(input.levels.at(-1)).toEqual({
      id: levelId,
      label: "Ancien niveau",
      minAge: 3,
      maxAge: null,
    });
    expect(input.instructors).toEqual([
      { id: julie, availabilities: [{ weekday: 3, startTime: "09:00", endTime: "18:00" }] },
    ]);
    expect(input).toMatchObject({
      weekdays: [1, 2, 3, 4, 5, 6, 7],
      dayStart: 8 * 60,
      dayEnd: 22 * 60,
      seasonStartDate: "2026-09-01",
      groupSizes: { child: 4, adult: 6 },
    });
    expect(await countStudentsWithoutGroup(db, season.id)).toBe(2);
  });
});
