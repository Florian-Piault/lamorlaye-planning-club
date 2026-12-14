import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SeasonInput } from "@/domain/validation";
import { openTestDatabase } from "@/test/database";
import { seedFullSeason, seedLesson, seedSeason } from "@/test/fixtures";
import type { AppDatabase } from "..";
import { isReadOnlyViolation } from "../readOnly";
import {
  countSeasonDeletion,
  createSeason,
  deleteSeason,
  duplicateSeason,
  getActiveSeason,
  listSeasons,
  updateSeason,
} from "./seasons";
import { createStudent } from "./students";

/**
 * Suppression d'une saison (§8.1, lot L38) : tout ce qui appartient à la
 * saison part, en une transaction ; les niveaux et les autres saisons restent ;
 * la saison terminée la plus récente repasse en cours si la saison en cours
 * est supprimée.
 */

const input = (name: string, startDate: string, endDate: string): SeasonInput => ({
  name,
  startDate,
  endDate,
  displayStartTime: "08:00",
  displayEndTime: "22:00",
  displayedDays: [1, 2, 3, 4, 5, 6, 7],
  lessonCourtsMax: null,
  childGroupSize: 4,
  adultGroupSize: 6,
});

/** Saison de chaque ligne, table par table (tables rattachées à une saison). */
const SEASON_OF: Record<string, string> = {
  courts: "SELECT t.*, t.season_id AS s FROM courts t",
  instructors: "SELECT t.*, t.season_id AS s FROM instructors t",
  instructor_availabilities:
    "SELECT t.*, i.season_id AS s FROM instructor_availabilities t JOIN instructors i ON i.id = t.instructor_id",
  instructor_unavailabilities:
    "SELECT t.*, i.season_id AS s FROM instructor_unavailabilities t JOIN instructors i ON i.id = t.instructor_id",
  groups: "SELECT t.*, t.season_id AS s FROM groups t",
  students: "SELECT t.*, t.season_id AS s FROM students t",
  student_availabilities:
    "SELECT t.*, st.season_id AS s FROM student_availabilities t JOIN students st ON st.id = t.student_id",
  group_students:
    "SELECT t.*, g.season_id AS s FROM group_students t JOIN groups g ON g.id = t.group_id",
  lessons: "SELECT t.*, t.season_id AS s FROM lessons t",
  lesson_exceptions: "SELECT t.*, t.season_id AS s FROM lesson_exceptions t",
  closures: "SELECT t.*, t.season_id AS s FROM closures t",
};

let database: AppDatabase;

beforeEach(async () => {
  database = await openTestDatabase();
});

afterEach(async () => {
  await database.driver.close();
});

/** Lignes de toutes les tables rattachées à une saison, sauf celles de `excluded`. */
async function rowsOutside(excluded: string | null) {
  const result: Record<string, unknown[][]> = {};
  for (const [table, query] of Object.entries(SEASON_OF)) {
    result[table] = await database.driver.query(
      `SELECT * FROM (${query}) WHERE s IS NOT ? ORDER BY id`,
      [excluded],
    );
  }
  return result;
}

/** Nombre de lignes de chaque table (toutes saisons). */
async function rowCounts() {
  const result: Record<string, number> = {};
  for (const table of Object.keys(SEASON_OF)) {
    const [[n]] = (await database.driver.query(`SELECT count(*) FROM ${table}`)) as [[number]];
    result[table] = n;
  }
  return result;
}

const levels = () => database.driver.query("SELECT * FROM levels ORDER BY id");
const pendingDeletions = () => database.driver.query("SELECT * FROM season_deletions");

/**
 * Trois saisons : 2025-2026 remplie puis terminée, 2026-2027 dupliquée
 * (terminée), 2027-2028 dupliquée (en cours). Plus un niveau utilisé.
 */
async function threeSeasons() {
  const db = database.db;
  const oldest = await createSeason(db, input("2025-2026", "2025-09-01", "2026-06-30"));
  const seeded = await seedFullSeason(db, oldest.id);
  const middle = (
    await duplicateSeason(db, oldest.id, input("2026-2027", "2026-09-01", "2027-06-30"))
  ).season;
  const current = (
    await duplicateSeason(db, middle.id, input("2027-2028", "2027-09-01", "2028-06-30"))
  ).season;
  return { oldest, middle, current, seeded };
}

describe("suppression d'une saison", () => {
  it("saison en cours : la saison terminée la plus récente repasse en cours, telle quelle", async () => {
    const { oldest, middle, current } = await threeSeasons();
    // Un cours, un changement d'une semaine précise, une fermeture et une indisponibilité
    // datée dans la saison en cours (non recopiés par la duplication).
    const ref = (table: string) =>
      database.driver
        .query(`SELECT id FROM ${table} WHERE season_id = ? LIMIT 1`, [current.id])
        .then((rows) => String(rows[0]?.[0]));
    const lessonId = await seedLesson(database.db, {
      seasonId: current.id,
      courtId: await ref("courts"),
      groupId: await ref("groups"),
      instructorId: await ref("instructors"),
    });
    await database.driver.batch([
      {
        sql: `INSERT INTO lesson_exceptions (id, season_id, kind, lesson_id, occurrence_date, cancellation_reason)
              VALUES ('x1', ?, 'cancellation', ?, '2027-09-08', 'rain')`,
        params: [current.id, lessonId],
      },
      {
        sql: `INSERT INTO closures (id, season_id, label, start_date, end_date)
              VALUES ('c1', ?, 'Toussaint', '2027-10-23', '2027-11-07')`,
        params: [current.id],
      },
      {
        sql: `INSERT INTO instructor_unavailabilities (id, instructor_id, starts_at, ends_at)
              VALUES ('u1', ?, '2027-11-02T00:00', '2027-11-03T00:00')`,
        params: [await ref("instructors")],
      },
    ]);
    const before = {
      others: await rowsOutside(current.id),
      levels: await levels(),
      seasons: await listSeasons(database.db),
    };
    // La saison supprimée a bien des lignes dans chaque table.
    const counts = await rowCounts();
    const others = Object.fromEntries(
      Object.entries(before.others).map(([t, rows]) => [t, rows.length]),
    );
    for (const table of Object.keys(SEASON_OF)) {
      expect(counts[table], table).toBeGreaterThan(others[table] ?? 0);
    }

    const reactivated = await deleteSeason(database.db, current.id);

    expect(reactivated?.id).toBe(middle.id);
    expect((await getActiveSeason(database.db))?.id).toBe(middle.id);
    const seasons = await listSeasons(database.db);
    expect(seasons.map((s) => [s.name, s.status])).toEqual([
      ["2026-2027", "active"],
      ["2025-2026", "archived"],
    ]);
    // Réglages de la saison remise en cours inchangés.
    const stored = (id: string) => before.seasons.find((s) => s.id === id);
    const { status: _s, updatedAt: _u, ...settings } = stored(middle.id) ?? {};
    expect(stored(middle.id)?.status).toBe("archived");
    expect(seasons.find((s) => s.id === middle.id)).toMatchObject(settings);
    expect(seasons.find((s) => s.id === oldest.id)).toEqual(stored(oldest.id));
    // Plus aucune ligne de la saison supprimée ; le reste à l'identique.
    expect(await rowsOutside(null)).toEqual(before.others);
    expect(await levels()).toEqual(before.levels);
    expect(await pendingDeletions()).toEqual([]);
    // La saison remise en cours est modifiable.
    await updateSeason(database.db, middle.id, input("2026-2027 bis", "2026-09-01", "2027-06-30"));
    expect((await getActiveSeason(database.db))?.name).toBe("2026-2027 bis");
  });

  it("saison terminée : la saison en cours reste en cours, rien d'autre ne change", async () => {
    const { oldest, middle, current } = await threeSeasons();
    const before = { others: await rowsOutside(oldest.id), levels: await levels() };

    // Saison terminée remplie : cours en deux versions (version précédente vidée par la
    // suppression), changements d'une semaine précise, fermeture, indisponibilité datée.
    expect(await deleteSeason(database.db, oldest.id)).toBeNull();

    expect((await listSeasons(database.db)).map((s) => [s.name, s.status])).toEqual([
      ["2027-2028", "active"],
      ["2026-2027", "archived"],
    ]);
    const after = await rowsOutside(null);
    expect(after).toEqual(before.others);
    expect(after.closures).toEqual([]);
    expect(after.lesson_exceptions).toEqual([]);
    expect(after.instructor_unavailabilities).toEqual([]);
    expect(await levels()).toEqual(before.levels);
    expect(await pendingDeletions()).toEqual([]);
    // La saison du milieu, toujours terminée, reste protégée.
    const refused = await updateSeason(
      database.db,
      middle.id,
      input("Renommée", "2026-09-01", "2027-06-30"),
    ).then(
      () => null,
      (e: unknown) => e,
    );
    expect(isReadOnlyViolation(refused)).toBe(true);
    expect((await getActiveSeason(database.db))?.id).toBe(current.id);
  });

  it("un élève recopié garde sa fiche dans les autres saisons", async () => {
    const { oldest, middle, current } = await threeSeasons();
    const names = async (seasonId: string) =>
      (
        await database.driver.query(
          "SELECT first_name FROM students WHERE season_id = ? ORDER BY first_name",
          [seasonId],
        )
      ).map(([n]) => n);
    expect(await names(middle.id)).toEqual(["Léa", "Tom", "Zoé"]);
    await deleteSeason(database.db, middle.id);
    await deleteSeason(database.db, current.id);
    // Plus de saison en cours après coup : 2025-2026 est la seule restante, remise en cours.
    expect((await getActiveSeason(database.db))?.id).toBe(oldest.id);
    expect(await names(oldest.id)).toEqual(["Léa", "Tom", "Zoé"]);
    const [[memberships]] = (await database.driver.query(
      "SELECT count(*) FROM group_students gs JOIN groups g ON g.id = gs.group_id WHERE g.season_id = ?",
      [oldest.id],
    )) as [[number]];
    expect(memberships).toBe(3);
  });

  it("seule saison : le club n'a plus de saison, les niveaux restent", async () => {
    const season = await seedSeason(database.db);
    await seedFullSeason(database.db, season.id);
    const before = await levels();
    expect(await deleteSeason(database.db, season.id)).toBeNull();
    expect(await listSeasons(database.db)).toEqual([]);
    expect(Object.values(await rowCounts()).every((n) => n === 0)).toBe(true);
    expect(await levels()).toEqual(before);
    expect(before.length).toBeGreaterThan(0);
    expect(await pendingDeletions()).toEqual([]);
  });

  it("une seule transaction : un échec sur la remise en cours ne change rien", async () => {
    const { middle, current } = await threeSeasons();
    // Échec simulé à la dernière écriture utile, après toutes les suppressions.
    await database.driver.run(
      `CREATE TRIGGER test_reactivation_fails BEFORE UPDATE ON seasons
       WHEN OLD.status = 'archived' AND NEW.status = 'active'
       BEGIN SELECT RAISE(ABORT, 'Remise en cours impossible (test).'); END`,
    );
    const before = {
      rows: await rowsOutside(null),
      seasons: await listSeasons(database.db),
      levels: await levels(),
    };
    expect(before.rows.students?.some((row) => row.at(-1) === current.id)).toBe(true);

    await expect(deleteSeason(database.db, current.id)).rejects.toThrow(
      /Remise en cours impossible/,
    );

    expect(await rowsOutside(null)).toEqual(before.rows);
    expect(await listSeasons(database.db)).toEqual(before.seasons);
    expect(await levels()).toEqual(before.levels);
    expect(await pendingDeletions()).toEqual([]);
    expect((await getActiveSeason(database.db))?.id).toBe(current.id);
    expect(before.seasons.find((s) => s.id === middle.id)?.status).toBe("archived");
  });

  it("saison introuvable : erreur, rien ne change", async () => {
    const season = await seedSeason(database.db);
    await expect(deleteSeason(database.db, "inconnue")).rejects.toThrow(/introuvable/);
    expect((await getActiveSeason(database.db))?.id).toBe(season.id);
  });
});

describe("récapitulatif de la suppression", () => {
  it("compte les fiches, les cours du planning habituel et les fermetures de la saison", async () => {
    const season = await seedSeason(database.db);
    await seedFullSeason(database.db, season.id);
    // 4 cours du planning habituel ; l'annulation et le cours ponctuel ne comptent pas.
    expect(await countSeasonDeletion(database.db, season.id)).toEqual({
      courts: 2,
      instructors: 2,
      groups: 2,
      students: 3,
      lessons: 4,
      closures: 1,
      ownStudents: 3,
    });
  });

  it("distingue les élèves inscrits dans aucune autre saison (règle des doublons)", async () => {
    const { oldest, middle, current } = await threeSeasons();
    // Recopiés dans les autres saisons : aucun élève propre.
    expect((await countSeasonDeletion(database.db, current.id)).ownStudents).toBe(0);
    // Un nouvel élève et un homonyme né un autre jour : propres à la saison en cours.
    const student = (firstName: string, birthDate: string | null) => ({
      lastName: "DUPONT",
      firstName,
      phone: "0600000000",
      birthDate,
      levelId: null,
      fftRanking: null,
      email: null,
      guardianName: null,
      guardianPhone: null,
      category: null,
      paidMinutes: null,
    });
    await createStudent(database.db, current.id, student("Inès", null), []);
    await createStudent(database.db, current.id, student("Tom", "2016-01-13"), []);
    // Même personne malgré la casse, les accents et une date inconnue d'un côté.
    await createStudent(database.db, current.id, student("zoe", "2018-02-02"), []);
    const counts = await countSeasonDeletion(database.db, current.id);
    expect(counts.students).toBe(6);
    expect(counts.ownStudents).toBe(2);
    expect((await countSeasonDeletion(database.db, oldest.id)).ownStudents).toBe(0);
    expect((await countSeasonDeletion(database.db, middle.id)).closures).toBe(0);
  });
});
