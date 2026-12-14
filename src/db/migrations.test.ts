// @vitest-environment node
import { readdirSync } from "node:fs";
import initSqlJs from "sql.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SqlDriver, SqlRow, SqlStatement } from "./driver";
import { openSqlJsDriver } from "./drivers/sqljs";
import {
  bundledMigrations,
  MigrationBackupError,
  migrate,
  migrateWithBackup,
  pendingMigrations,
  splitStatements,
} from "./migrate";

/**
 * Migration 0005 (téléphone de l'élève facultatif, v1.1) appliquée à une base
 * v1.0 : schéma des migrations 0000 à 0004, avec une saison active et une
 * saison archivée remplies. Rien ne doit se perdre, et les garde-fous (clés
 * étrangères, lecture seule des saisons archivées) doivent rester en place.
 */

const V1_0 = bundledMigrations.filter((m) => m.tag < "0005");

/** Migrations qu'une base v1.0 reçoit à la mise à jour. */
const SINCE_V1_0 = [
  "0005_student_phone_optional",
  "0006_student_availabilities",
  "0007_season_lesson_courts_max",
  "0008_club_levels_optional_max_size",
  "0009_student_sex_category_paid_minutes",
  "0010_season_group_sizes",
  "0011_student_drop_sex",
  "0012_level_age_range",
  "0013_season_deletions",
];

/** Migrations jusqu'à 0012 : comparaison des déclencheurs avant 0013, qui en recrée. */
const UNTIL_0012 = bundledMigrations.filter((m) => m.tag < "0013");

let driver: SqlDriver | undefined;

afterEach(async () => {
  await driver?.close();
  driver = undefined;
});

/**
 * Données d'un club en v1.0 : deux saisons (2025-2026 archivée, 2026-2027 active).
 * `archived` s'ajoute à la saison passée avant son archivage.
 */
function v1Data(level: string, archived: SqlStatement[] = []): SqlStatement[] {
  const season = (id: string, name: string, start: string, end: string): SqlStatement => ({
    sql: `INSERT INTO seasons (id, name, start_date, end_date, status, displayed_days)
          VALUES (?, ?, ?, ?, 'active', '[1,2,3,4,5,6]')`,
    params: [id, name, start, end],
  });
  const group = (id: string, seasonId: string): SqlStatement => ({
    sql: "INSERT INTO groups (id, season_id, name, level_id, max_size) VALUES (?, ?, 'Galaxie vert', ?, 8)",
    params: [id, seasonId, level],
  });
  const member = (id: string, groupId: string, studentId: string): SqlStatement => ({
    sql: `INSERT INTO group_students (id, group_id, student_id, created_at, updated_at)
          VALUES (?, ?, ?, '2025-09-02T10:00:00.000Z', '2025-09-02T10:00:00.000Z')`,
    params: [id, groupId, studentId],
  });
  return [
    // Saison passée, remplie puis archivée (une seule saison active à la fois).
    season("s1", "2025-2026", "2025-09-01", "2026-06-30"),
    group("g1", "s1"),
    {
      sql: `INSERT INTO students (id, season_id, last_name, first_name, phone, birth_date, level_id,
              fft_ranking, email, guardian_name, guardian_phone, created_at, updated_at)
            VALUES ('e1', 's1', 'Martin', 'Léa', '06 11 22 33 44', '2017-03-12', ?, '30/2',
                    'lea@exemple.fr', 'Paul Martin', '06 99 88 77 66',
                    '2025-09-02T10:00:00.000Z', '2025-09-03T10:00:00.000Z')`,
      params: [level],
    },
    member("m1", "g1", "e1"),
    ...archived,
    { sql: "UPDATE seasons SET status = 'archived' WHERE id = 's1'" },
    // Saison active.
    season("s2", "2026-2027", "2026-09-01", "2027-06-30"),
    group("g2", "s2"),
    {
      sql: `INSERT INTO students (id, season_id, last_name, first_name, phone, birth_date, level_id,
              fft_ranking, email, guardian_name, guardian_phone, created_at, updated_at)
            VALUES ('e2', 's2', 'Martin', 'Léa', '06 11 22 33 44', '2017-03-12', ?, NULL,
                    NULL, NULL, NULL, '2026-09-02T10:00:00.000Z', '2026-09-02T10:00:00.000Z'),
                   ('e3', 's2', 'Durand', 'Tom', '0622334455', NULL, NULL, NULL, NULL, NULL,
                    NULL, '2026-09-02T10:00:00.000Z', '2026-09-02T10:00:00.000Z')`,
      params: [level],
    },
    member("m2", "g2", "e2"),
    member("m3", "g2", "e3"),
  ];
}

/** Base v1.0 remplie, ouverte par le pilote de l'application. */
async function v1Database(archived: SqlStatement[] = []): Promise<SqlDriver> {
  const sqlDriver = await openSqlJsDriver();
  await migrate(sqlDriver, V1_0);
  const [[level]] = (await sqlDriver.query("SELECT id FROM levels ORDER BY sort_order")) as [
    [string],
  ];
  await sqlDriver.batch(v1Data(level, archived));
  return sqlDriver;
}

const dump = (d: SqlDriver, table: string) => d.query(`SELECT * FROM ${table} ORDER BY id`);

/** Noms des colonnes d'une table. */
async function columnsOf(d: SqlDriver, table: string): Promise<string[]> {
  return (await d.query(`PRAGMA table_info(${table})`)).map(([, name]) => String(name));
}

/**
 * Contenu d'une table limité à des colonnes données : compare une table avant
 * et après des migrations qui lui ajoutent des colonnes.
 */
const dumpColumns = (d: SqlDriver, table: string, columns: readonly string[]) =>
  d.query(`SELECT ${columns.map((c) => `"${c}"`).join(", ")} FROM ${table} ORDER BY id`);

/** Déclencheurs de la base (lecture seule des saisons archivées). */
const triggers = (d: SqlDriver) =>
  d.query("SELECT name, sql FROM sqlite_master WHERE type = 'trigger' ORDER BY name");

describe("migrations embarquées", () => {
  it("comprennent tous les fichiers de src/db/migrations, dans l'ordre", () => {
    // Liste lue sur le disque à chaque exécution : si elle diffère, `migrate.ts`
    // vient d'un cache de transformation périmé (voir le commentaire de
    // `import.meta.glob` dans `migrate.ts`).
    const files = readdirSync(new URL("./migrations", import.meta.url))
      .filter((name) => name.endsWith(".sql"))
      .map((name) => name.replace(/\.sql$/, ""))
      .sort();
    expect(files).toContain("0006_student_availabilities");
    expect(bundledMigrations.map((m) => m.tag)).toEqual(files);
  });
});

describe("migration 0005 : téléphone de l'élève facultatif", () => {
  it("migre une base v1.0 sans perte", async () => {
    const d = await v1Database();
    driver = d;
    const studentColumns = await columnsOf(d, "students");
    const before = {
      students: await dump(d, "students"),
      memberships: await dump(d, "group_students"),
    };
    expect(before.memberships).toHaveLength(3);
    expect(await pendingMigrations(d)).toEqual(SINCE_V1_0);
    expect(SINCE_V1_0).toContain("0005_student_phone_optional");

    expect(await migrate(d)).toEqual(SINCE_V1_0);
    expect(await pendingMigrations(d)).toEqual([]);

    // Mêmes élèves, mêmes valeurs (horodatages compris), même composition des groupes.
    expect(await dumpColumns(d, "students", studentColumns)).toEqual(before.students);
    expect(await dump(d, "group_students")).toEqual(before.memberships);
    expect(await d.query("PRAGMA foreign_key_check")).toEqual([]);
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);

    // Colonne nullable, index recréés.
    const phone = (await d.query("PRAGMA table_info(students)")).find(([, n]) => n === "phone");
    expect(phone?.[3]).toBe(0);
    const indexes = (
      await d.query(
        "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name IN ('students', 'group_students') AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
    ).map(([name]) => name);
    expect(indexes).toEqual([
      "group_students_student_idx",
      "group_students_unique_idx",
      "students_identity_idx",
      "students_season_idx",
    ]);
  });

  it("garde les clés étrangères et la lecture seule des saisons archivées", async () => {
    const d = await v1Database();
    driver = d;
    await migrate(d);

    // Élève sans téléphone, joignable par son responsable.
    await d.run(
      "INSERT INTO students (id, season_id, last_name, first_name, phone, guardian_phone) VALUES ('e4', 's2', 'Petit', 'Zoé', NULL, '0600000000')",
    );
    // La composition désigne la nouvelle table des élèves : contrôle et cascade intacts.
    await d.run("INSERT INTO group_students (id, group_id, student_id) VALUES ('m4', 'g2', 'e4')");
    await expect(
      d.run("INSERT INTO group_students (id, group_id, student_id) VALUES ('m5', 'g2', 'zz')"),
    ).rejects.toThrow(/FOREIGN KEY/);
    await d.run("DELETE FROM students WHERE id = 'e4'");
    expect(await d.query("SELECT id FROM group_students WHERE student_id = 'e4'")).toEqual([]);
    const references = await d.query("PRAGMA foreign_key_list(group_students)");
    expect(references.map((row) => row[2]).sort()).toEqual(["groups", "students"]);

    // Saison archivée : élèves, composition et niveaux utilisés restent protégés.
    const readOnly = /Saison archivée : lecture seule\./;
    await expect(d.run("UPDATE students SET phone = NULL WHERE id = 'e1'")).rejects.toThrow(
      readOnly,
    );
    await expect(d.run("DELETE FROM students WHERE id = 'e1'")).rejects.toThrow(readOnly);
    await expect(
      d.run(
        "INSERT INTO students (id, season_id, last_name, first_name) VALUES ('x', 's1', 'A', 'B')",
      ),
    ).rejects.toThrow(readOnly);
    await expect(d.run("DELETE FROM group_students WHERE id = 'm1'")).rejects.toThrow(readOnly);
    await expect(
      d.run("DELETE FROM levels WHERE id = (SELECT level_id FROM students WHERE id = 'e1')"),
    ).rejects.toThrow(readOnly);

    // L'effacement RGPD reste possible dans une saison archivée.
    await d.batch([
      { sql: "INSERT INTO student_erasures (id, student_id) VALUES ('r1', 'e1')" },
      { sql: "DELETE FROM students WHERE id = 'e1'" },
      { sql: "DELETE FROM student_erasures WHERE id = 'r1'" },
    ]);
    expect(await d.query("SELECT id FROM group_students WHERE student_id = 'e1'")).toEqual([]);
  });

  it("migre une sauvegarde v1.0 rouverte depuis son fichier", async () => {
    // Fichier de sauvegarde v1.0 : octets d'une base migrée et remplie par la v1.0.
    const SQL = await initSqlJs();
    const file = new SQL.Database();
    file.run("CREATE TABLE __migrations (tag TEXT PRIMARY KEY NOT NULL, applied_at TEXT NOT NULL)");
    for (const migration of V1_0) {
      for (const statement of splitStatements(migration.sql)) file.run(statement);
      file.run("INSERT INTO __migrations (tag, applied_at) VALUES (?, ?)", [
        migration.tag,
        "2026-06-01T10:00:00.000Z",
      ]);
    }
    const level = String(file.exec("SELECT id FROM levels ORDER BY sort_order")[0]?.values[0]?.[0]);
    for (const { sql, params } of v1Data(level)) {
      file.run(sql, params ? (params as string[]) : undefined);
    }
    const bytes = file.export();
    file.close();

    const d = await openSqlJsDriver({ data: bytes });
    driver = d;
    expect(await migrate(d)).toEqual(SINCE_V1_0);
    expect(await d.query("SELECT count(*) FROM students")).toEqual([[3]]);
    expect(await d.query("SELECT count(*) FROM group_students")).toEqual([[3]]);
    expect(await d.query("PRAGMA foreign_key_check")).toEqual([]);
  });
});

describe("sauvegarde avant mise à jour", () => {
  it("sauvegarde une base existante avant de la migrer, et elle seule", async () => {
    const d = await v1Database();
    driver = d;
    const calls: string[] = [];
    // Simule la commande Tauri « backup_before_migration ».
    const backup = vi.fn(async () => {
      calls.push(`sauvegarde (${(await pendingMigrations(d)).join(", ")})`);
    });
    expect(await migrateWithBackup(d, backup)).toEqual(SINCE_V1_0);
    // Copie faite avant la migration, quand la base était encore en v1.0.
    expect(calls).toEqual([`sauvegarde (${SINCE_V1_0.join(", ")})`]);

    // Base déjà à jour : aucune copie.
    expect(await migrateWithBackup(d, backup)).toEqual([]);
    expect(backup).toHaveBeenCalledTimes(1);
  });

  it("ne sauvegarde pas une base neuve", async () => {
    const d = await openSqlJsDriver();
    driver = d;
    const backup = vi.fn(async () => {});
    expect(await migrateWithBackup(d, backup)).toEqual(bundledMigrations.map((m) => m.tag));
    expect(backup).not.toHaveBeenCalled();
  });

  it("ne migre rien si la sauvegarde échoue, avec un message clair", async () => {
    const d = await v1Database();
    driver = d;
    // Erreur renvoyée par la commande Rust : un simple texte.
    const failing = vi.fn(async () => {
      throw "Espace disque insuffisant";
    });
    const error = await migrateWithBackup(d, failing).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MigrationBackupError);
    expect((error as Error).message).toBe(
      "Impossible de sauvegarder avant la mise à jour : Espace disque insuffisant",
    );
    // La base reste en v1.0 ; un nouvel essai réussi la migre.
    expect(await pendingMigrations(d)).toEqual(SINCE_V1_0);
    expect(await migrateWithBackup(d, async () => {})).toEqual(SINCE_V1_0);
  });
});

describe("migration 0006 : disponibilités des élèves", () => {
  /** Base v1.1 (migrations 0000 à 0005) remplie, puis mise à jour. */
  async function v1_1Database(): Promise<SqlDriver> {
    const d = await v1Database();
    await migrate(
      d,
      bundledMigrations.filter((m) => m.tag < "0006"),
    );
    return d;
  }

  it("ajoute la table sans toucher aux élèves ni aux groupes", async () => {
    const d = await v1_1Database();
    driver = d;
    // Colonnes d'origine : 0009 en ajoute d'autres, vides.
    const studentColumns = await columnsOf(d, "students");
    const before = {
      students: await dump(d, "students"),
      memberships: await dump(d, "group_students"),
    };
    expect(await migrate(d)).toEqual([
      "0006_student_availabilities",
      "0007_season_lesson_courts_max",
      "0008_club_levels_optional_max_size",
      "0009_student_sex_category_paid_minutes",
      "0010_season_group_sizes",
      "0011_student_drop_sex",
      "0012_level_age_range",
      "0013_season_deletions",
    ]);
    expect(await dumpColumns(d, "students", studentColumns)).toEqual(before.students);
    expect(await dump(d, "group_students")).toEqual(before.memberships);
    expect(await d.query("SELECT count(*) FROM student_availabilities")).toEqual([[0]]);
    const references = await d.query("PRAGMA foreign_key_list(student_availabilities)");
    expect(references.map((row) => [row[2], row[6]])).toEqual([["students", "CASCADE"]]);
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);
  });

  it("refuse un jour hors de 1 à 7 et une plage dont le début n'est pas avant la fin", async () => {
    const d = await v1_1Database();
    driver = d;
    await migrate(d);
    const insert = (id: string, weekday: number, start: string, end: string) =>
      d.run(
        `INSERT INTO student_availabilities (id, student_id, weekday, start_time, end_time)
         VALUES ('${id}', 'e3', ${weekday}, '${start}', '${end}')`,
      );

    await expect(insert("j0", 0, "14:00", "18:00")).rejects.toThrow(
      /student_availabilities_weekday_check/,
    );
    await expect(insert("j8", 8, "14:00", "18:00")).rejects.toThrow(
      /student_availabilities_weekday_check/,
    );
    await expect(insert("vide", 3, "14:00", "14:00")).rejects.toThrow(
      /student_availabilities_times_check/,
    );
    await expect(insert("inverse", 3, "18:00", "14:00")).rejects.toThrow(
      /student_availabilities_times_check/,
    );
    await insert("lundi", 1, "08:00", "09:00");
    await insert("dimanche", 7, "08:00", "09:00");
    expect(await d.query("SELECT id FROM student_availabilities ORDER BY id")).toEqual([
      ["dimanche"],
      ["lundi"],
    ]);
  });

  it("emporte les plages avec l'élève et protège celles d'une saison archivée", async () => {
    const d = await v1_1Database();
    driver = d;
    await migrate(d);
    const insert = (id: string, studentId: string, weekday = 3) =>
      d.run(
        `INSERT INTO student_availabilities (id, student_id, weekday, start_time, end_time)
         VALUES ('${id}', '${studentId}', ${weekday}, '14:00', '18:00')`,
      );

    // Saison active : plages libres (jour contrôlé), supprimées avec l'élève.
    await expect(insert("p0", "e3", 8)).rejects.toThrow(/CHECK/);
    await insert("p3", "e3");
    await d.run("DELETE FROM students WHERE id = 'e3'");
    expect(await d.query("SELECT id FROM student_availabilities")).toEqual([]);

    // Saison archivée : lecture seule…
    await insert("p2", "e2");
    await d.run("UPDATE seasons SET status = 'archived' WHERE id = 's2'");
    const readOnly = /Saison archivée : lecture seule\./;
    await expect(insert("p4", "e2", 6)).rejects.toThrow(readOnly);
    await expect(
      d.run("UPDATE student_availabilities SET end_time = '19:00' WHERE id = 'p2'"),
    ).rejects.toThrow(readOnly);
    await expect(d.run("DELETE FROM student_availabilities WHERE id = 'p2'")).rejects.toThrow(
      readOnly,
    );
    // …sauf l'effacement RGPD de l'élève, qui emporte ses plages.
    await d.batch([
      { sql: "INSERT INTO student_erasures (id, student_id) VALUES ('r2', 'e2')" },
      { sql: "DELETE FROM group_students WHERE student_id = 'e2'" },
      { sql: "DELETE FROM students WHERE id = 'e2'" },
      { sql: "DELETE FROM student_erasures WHERE id = 'r2'" },
    ]);
    expect(await d.query("SELECT id FROM student_availabilities")).toEqual([]);
  });
});

describe("migration 0007 : courts réservés aux cours", () => {
  /** Base v1.2 (migrations 0000 à 0006) remplie, puis mise à jour. */
  async function v1_2Database(): Promise<SqlDriver> {
    const d = await v1Database();
    await migrate(
      d,
      bundledMigrations.filter((m) => m.tag < "0007"),
    );
    return d;
  }

  it("ajoute le réglage vide sans toucher aux saisons ni à leur lecture seule", async () => {
    const d = await v1_2Database();
    driver = d;
    const before = await d.query(
      "SELECT id, name, status, displayed_days FROM seasons ORDER BY id",
    );
    expect(await migrate(d)).toEqual([
      "0007_season_lesson_courts_max",
      "0008_club_levels_optional_max_size",
      "0009_student_sex_category_paid_minutes",
      "0010_season_group_sizes",
      "0011_student_drop_sex",
      "0012_level_age_range",
      "0013_season_deletions",
    ]);
    expect(
      await d.query("SELECT id, name, status, displayed_days FROM seasons ORDER BY id"),
    ).toEqual(before);
    expect(await d.query("SELECT lesson_courts_max FROM seasons ORDER BY id")).toEqual([
      [null],
      [null],
    ]);
    await expect(d.run("UPDATE seasons SET lesson_courts_max = 2 WHERE id = 's1'")).rejects.toThrow(
      /Saison archivée : lecture seule\./,
    );
    await d.run("UPDATE seasons SET lesson_courts_max = 2 WHERE id = 's2'");
    expect(await d.query("SELECT lesson_courts_max FROM seasons WHERE id = 's2'")).toEqual([[2]]);
    await expect(d.run("UPDATE seasons SET lesson_courts_max = 0 WHERE id = 's2'")).rejects.toThrow(
      /seasons_lesson_courts_max_check/,
    );
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);
  });
});

describe("migration 0008 : niveaux du club et effectif maximum facultatif", () => {
  const CLUB_LEVELS = [
    "Baby tennis",
    "Mini tennis",
    "Initiation",
    "Perfectionnement",
    "Entraînement",
  ];
  const TAG = "0008_club_levels_optional_max_size";
  const before0008 = bundledMigrations.filter((m) => m.tag < "0008");

  /**
   * Base v1.2 (migrations antérieures à 0008) remplie : en plus des données
   * v1.0 (« Galaxie blanc » sur les groupes et élèves des deux saisons), un
   * court, un moniteur, deux cours (dont l'un désigne l'autre comme version
   * précédente), une annulation et un cours ponctuel ; « Galaxie vert » sur un
   * seul élève ; « Compétition » sur un seul groupe, de la saison archivée ; un
   * niveau ajouté par le club et un ancien niveau par défaut renommé.
   */
  async function v1_2Database(): Promise<SqlDriver> {
    const d = await v1Database([
      {
        sql: `INSERT INTO groups (id, season_id, name, level_id, max_size)
              SELECT 'g0', 's1', 'Compétition', id, 6 FROM levels WHERE label = 'Compétition'`,
      },
    ]);
    await migrate(d, before0008);
    const level = async (label: string) =>
      String((await d.query("SELECT id FROM levels WHERE label = ?", [label]))[0]?.[0]);
    const galaxieVert = await level("Galaxie vert");
    const confirme = await level("Confirmé");
    await d.batch([
      { sql: "INSERT INTO levels (id, label, sort_order) VALUES ('loisir', 'Loisir', 10)" },
      { sql: "UPDATE levels SET label = 'Ados' WHERE id = ?", params: [confirme] },
      {
        sql: `INSERT INTO students (id, season_id, last_name, first_name, phone, level_id)
              VALUES ('e5', 's2', 'Petit', 'Zoé', '0600000000', ?)`,
        params: [galaxieVert],
      },
      { sql: "INSERT INTO courts (id, season_id, name) VALUES ('c1', 's2', 'Court 1')" },
      {
        sql: `INSERT INTO instructors (id, season_id, last_name, first_name, color, initials)
              VALUES ('i1', 's2', 'Martin', 'Julie', '#2563EB', 'JM')`,
      },
      {
        // La version précédente est insérée après le cours qui la désigne.
        sql: `INSERT INTO lessons (id, season_id, weekday, start_time, duration_minutes, court_id,
                group_id, instructor_id, effective_from, effective_to, previous_lesson_id, note,
                created_at, updated_at)
              VALUES ('l2', 's2', 3, '15:00', 90, 'c1', 'g2', 'i1', '2027-01-01', NULL, 'l1',
                      'Nouvel horaire', '2026-12-01T10:00:00.000Z', '2026-12-01T10:00:00.000Z'),
                     ('l1', 's2', 3, '14:00', 60, 'c1', 'g2', 'i1', '2026-09-01', '2026-12-31',
                      NULL, NULL, '2026-09-02T10:00:00.000Z', '2026-09-02T10:00:00.000Z')`,
      },
      {
        sql: `INSERT INTO lesson_exceptions (id, season_id, kind, lesson_id, occurrence_date, date,
                start_time, duration_minutes, court_id, instructor_id, group_id,
                cancellation_reason, created_at, updated_at)
              VALUES ('x1', 's2', 'cancellation', 'l1', '2026-09-09', NULL, NULL, NULL, NULL, NULL,
                      NULL, 'rain', '2026-09-09T10:00:00.000Z', '2026-09-09T10:00:00.000Z'),
                     ('x2', 's2', 'one_off', NULL, NULL, '2026-10-17', '10:00', 60, 'c1', 'i1',
                      'g2', NULL, '2026-10-01T10:00:00.000Z', '2026-10-01T10:00:00.000Z')`,
      },
    ]);
    return d;
  }

  const TABLES = ["groups", "group_students", "lessons", "lesson_exceptions", "students"];

  it("conserve groupes, composition, cours et exceptions", async () => {
    const d = await v1_2Database();
    driver = d;
    const before = new Map<string, unknown>();
    for (const table of TABLES) before.set(table, await dump(d, table));
    expect(await d.query("SELECT count(*) FROM lessons")).toEqual([[2]]);
    expect(await d.query("SELECT count(*) FROM lesson_exceptions")).toEqual([[2]]);
    expect(await d.query("SELECT count(*) FROM group_students")).toEqual([[3]]);
    const schemaOf = (type: string) =>
      d.query(
        `SELECT name, tbl_name, sql FROM sqlite_master
         WHERE type = '${type}' AND name NOT LIKE 'sqlite_%' ORDER BY name`,
      );
    const triggersBefore = await schemaOf("trigger");
    const indexesBefore = await schemaOf("index");

    // 0008 seule : les migrations suivantes (0009) ajoutent des colonnes à `students`.
    expect(
      await migrate(
        d,
        bundledMigrations.filter((m) => m.tag <= TAG),
      ),
    ).toEqual([TAG]);

    for (const table of TABLES) expect(await dump(d, table)).toEqual(before.get(table));
    expect(await d.query("PRAGMA foreign_key_check")).toEqual([]);
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);
    // Déclencheurs et index recréés à l'identique, rattachés aux tables définitives.
    expect(await schemaOf("trigger")).toEqual(triggersBefore);
    expect(await schemaOf("index")).toEqual(indexesBefore);
    expect(await d.query("SELECT name FROM sqlite_master WHERE name LIKE '%new%'")).toEqual([]);
    const references = async (table: string) =>
      (await d.query(`PRAGMA foreign_key_list(${table})`))
        .map((row) => `${row[3]}→${row[2]} ${row[6]}`)
        .sort();
    expect(await references("group_students")).toEqual([
      "group_id→groups CASCADE",
      "student_id→students CASCADE",
    ]);
    expect(await references("lessons")).toEqual([
      "court_id→courts RESTRICT",
      "group_id→groups RESTRICT",
      "instructor_id→instructors RESTRICT",
      "previous_lesson_id→lessons SET NULL",
      "season_id→seasons CASCADE",
    ]);
    expect(await references("lesson_exceptions")).toEqual([
      "court_id→courts RESTRICT",
      "group_id→groups RESTRICT",
      "instructor_id→instructors RESTRICT",
      "lesson_id→lessons CASCADE",
      "season_id→seasons CASCADE",
    ]);
  });

  it("rend l'effectif maximum facultatif, avec les mêmes contrôles", async () => {
    const d = await v1_2Database();
    driver = d;
    await migrate(d);

    const maxSize = (await d.query("PRAGMA table_info(groups)")).find(([, n]) => n === "max_size");
    expect(maxSize?.[3]).toBe(0);
    await d.run("INSERT INTO groups (id, season_id, name) VALUES ('g3', 's2', 'Libre')");
    expect(await d.query("SELECT max_size FROM groups WHERE id = 'g3'")).toEqual([[null]]);
    await expect(
      d.run("INSERT INTO groups (id, season_id, name, max_size) VALUES ('g4', 's2', 'Vide', 0)"),
    ).rejects.toThrow(/groups_max_size_check/);
    await expect(
      d.run(
        "INSERT INTO groups (id, season_id, name, min_age, max_age) VALUES ('g5', 's2', 'Âges', 10, 8)",
      ),
    ).rejects.toThrow(/groups_age_range_check/);

    // Un groupe qui a des cours ne se supprime pas ; supprimer un cours emporte ses exceptions
    // et détache la version suivante.
    await expect(d.run("DELETE FROM groups WHERE id = 'g2'")).rejects.toThrow(/FOREIGN KEY/);
    await d.run("DELETE FROM lesson_exceptions WHERE id = 'x2'");
    await d.run("DELETE FROM lessons WHERE id = 'l1'");
    expect(await d.query("SELECT id FROM lesson_exceptions")).toEqual([]);
    expect(await d.query("SELECT previous_lesson_id FROM lessons WHERE id = 'l2'")).toEqual([
      [null],
    ]);
    await d.run("DELETE FROM lessons WHERE id = 'l2'");
    // Sans cours, la suppression du groupe emporte sa composition.
    await d.run("DELETE FROM groups WHERE id = 'g2'");
    expect(await d.query("SELECT id FROM group_students WHERE group_id = 'g2'")).toEqual([]);
  });

  it("garde la lecture seule des saisons archivées", async () => {
    const d = await v1_2Database();
    driver = d;
    await migrate(d);
    const readOnly = /Saison archivée : lecture seule\./;
    // Saison 2025-2026, archivée avant la migration.
    await expect(d.run("UPDATE groups SET max_size = NULL WHERE id = 'g1'")).rejects.toThrow(
      readOnly,
    );
    await expect(d.run("DELETE FROM group_students WHERE id = 'm1'")).rejects.toThrow(readOnly);
    await expect(
      d.run("INSERT INTO groups (id, season_id, name) VALUES ('g6', 's1', 'Archivé')"),
    ).rejects.toThrow(readOnly);
    await expect(d.run("DELETE FROM levels WHERE label = 'Galaxie blanc'")).rejects.toThrow(
      readOnly,
    );
    // Saison 2026-2027, archivée après : cours et exceptions protégés.
    await d.run("UPDATE seasons SET status = 'archived' WHERE id = 's2'");
    await expect(d.run("UPDATE lessons SET note = 'x' WHERE id = 'l1'")).rejects.toThrow(readOnly);
    await expect(d.run("DELETE FROM lessons WHERE id = 'l2'")).rejects.toThrow(readOnly);
    await expect(d.run("UPDATE lesson_exceptions SET note = 'x' WHERE id = 'x1'")).rejects.toThrow(
      readOnly,
    );
    await expect(d.run("DELETE FROM lesson_exceptions WHERE id = 'x2'")).rejects.toThrow(readOnly);
    await expect(d.run("DELETE FROM group_students WHERE id = 'm2'")).rejects.toThrow(readOnly);
  });

  it("met en tête les niveaux du club, désactive les anciens utilisés et supprime les autres", async () => {
    const d = await v1_2Database();
    driver = d;
    await migrate(d);

    const rows = await d.query("SELECT label, active FROM levels ORDER BY sort_order, label");
    expect(rows.slice(0, 5)).toEqual(CLUB_LEVELS.map((label) => [label, 1]));
    expect(rows.slice(5)).toEqual([
      // Utilisés (groupes et élèves des deux saisons ; un élève seul ; un groupe
      // seul, d'une saison archivée) : désactivés.
      ["Galaxie blanc", 0],
      ["Galaxie vert", 0],
      // Renommé par le club : devenu le sien, inchangé.
      ["Ados", 1],
      ["Compétition", 0],
      // Ajouté par le club : inchangé.
      ["Loisir", 1],
    ]);
    // Élèves et groupes gardent leur niveau.
    expect(
      await d.query(
        `SELECT x.id, l.label FROM (SELECT id, level_id FROM students UNION ALL
           SELECT id, level_id FROM groups) x JOIN levels l ON l.id = x.level_id ORDER BY x.id`,
      ),
    ).toEqual([
      ["e1", "Galaxie blanc"],
      ["e2", "Galaxie blanc"],
      ["e5", "Galaxie vert"],
      ["g0", "Compétition"],
      ["g1", "Galaxie blanc"],
      ["g2", "Galaxie blanc"],
    ]);
  });

  it("ne garde que les 5 niveaux du club sur une base neuve", async () => {
    const d = await openSqlJsDriver();
    driver = d;
    await migrate(d);
    expect(await d.query("SELECT label, active FROM levels ORDER BY sort_order")).toEqual(
      CLUB_LEVELS.map((label) => [label, 1]),
    );
  });

  it("migre une saison archivée qui a un cours en deux versions", async () => {
    // Supprimer l'ancienne table `lessons` vide `previous_lesson_id` (ON DELETE SET NULL sur
    // elle-même), ce que refusait `lessons_archived_update` dans une saison archivée.
    const d = await v1Database([
      { sql: "INSERT INTO courts (id, season_id, name) VALUES ('c0', 's1', 'Court 1')" },
      {
        sql: `INSERT INTO instructors (id, season_id, last_name, first_name, color, initials)
              VALUES ('i0', 's1', 'Martin', 'Julie', '#2563EB', 'JM')`,
      },
      {
        sql: `INSERT INTO lessons (id, season_id, weekday, start_time, duration_minutes, court_id,
                group_id, instructor_id, effective_from, effective_to, previous_lesson_id)
              VALUES ('a1', 's1', 3, '14:00', 60, 'c0', 'g1', 'i0', '2025-09-01', '2025-12-31', NULL),
                     ('a2', 's1', 3, '15:00', 60, 'c0', 'g1', 'i0', '2026-01-01', NULL, 'a1')`,
      },
    ]);
    driver = d;
    await migrate(d, before0008);
    const lessonsBefore = await dump(d, "lessons");

    expect(
      await migrate(
        d,
        bundledMigrations.filter((m) => m.tag <= TAG),
      ),
    ).toEqual([TAG]);
    expect(await dump(d, "lessons")).toEqual(lessonsBefore);
    await expect(
      d.run("UPDATE lessons SET previous_lesson_id = NULL WHERE id = 'a2'"),
    ).rejects.toThrow(/lecture seule/);
    // Puis jusqu'à la dernière migration.
    await migrate(d);
    expect(await d.query("SELECT previous_lesson_id FROM lessons WHERE id = 'a2'")).toEqual([
      ["a1"],
    ]);
  });

  it("n'ajoute pas en double un niveau du club déjà créé", async () => {
    const d = await openSqlJsDriver();
    driver = d;
    await migrate(d, before0008);
    await d.run("INSERT INTO levels (id, label, sort_order) VALUES ('own', 'initiation', 10)");
    await migrate(d);
    expect(await d.query("SELECT id, label FROM levels ORDER BY sort_order")).toEqual([
      ["12035849-36d7-43b0-b989-b414c8751232", "Baby tennis"],
      ["0f805dfd-ab65-4c10-a401-3b461bcfb7a4", "Mini tennis"],
      ["ced8caa9-9398-40bc-8a9d-9853ab7165d6", "Perfectionnement"],
      ["e3d70fa6-39a5-4790-9398-b76b61b5c84f", "Entraînement"],
      ["own", "initiation"],
    ]);
  });
});

describe("migration 0009 : sexe, catégorie et durée payée de l'élève", () => {
  /** Base v1.3 (migrations 0000 à 0008) remplie, avant la mise à jour. */
  async function v1_3Database(): Promise<SqlDriver> {
    const d = await v1Database();
    await migrate(
      d,
      bundledMigrations.filter((m) => m.tag < "0009"),
    );
    await d.run(
      `INSERT INTO student_availabilities (id, student_id, weekday, start_time, end_time)
       VALUES ('p3', 'e3', 3, '14:00', '18:00')`,
    );
    return d;
  }

  /** Migrations jusqu'à 0009 : 0011 retire ensuite le sexe. */
  const upTo0009 = bundledMigrations.filter((m) => m.tag < "0010");

  it("ajoute trois colonnes vides sans toucher aux élèves, à leurs groupes ni à leurs plages", async () => {
    const d = await v1_3Database();
    driver = d;
    const studentColumns = await columnsOf(d, "students");
    const before = {
      students: await dump(d, "students"),
      memberships: await dump(d, "group_students"),
      availabilities: await dump(d, "student_availabilities"),
      triggers: await triggers(d),
    };
    expect(before.memberships).toHaveLength(3);
    expect(before.availabilities).toHaveLength(1);
    expect(before.triggers.map(([name]) => name)).toContain("students_archived_update");

    expect(await migrate(d, upTo0009)).toEqual(["0009_student_sex_category_paid_minutes"]);

    expect(await dumpColumns(d, "students", studentColumns)).toEqual(before.students);
    expect(await dump(d, "group_students")).toEqual(before.memberships);
    expect(await dump(d, "student_availabilities")).toEqual(before.availabilities);
    expect(await triggers(d)).toEqual(before.triggers);
    expect(await d.query("SELECT sex, category, paid_minutes FROM students")).toEqual([
      [null, null, null],
      [null, null, null],
      [null, null, null],
    ]);
    const added = (await d.query("PRAGMA table_info(students)"))
      .filter(([, name]) => ["sex", "category", "paid_minutes"].includes(String(name)))
      .map(([, name, type, notNull]) => [name, type, notNull]);
    expect(added).toEqual([
      ["sex", "TEXT", 0],
      ["category", "TEXT", 0],
      ["paid_minutes", "INTEGER", 0],
    ]);
    expect(await d.query("PRAGMA foreign_key_check")).toEqual([]);
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);
  });

  it("n'accepte que F/M, enfant/adulte et 60/90 minutes, ou une valeur vide", async () => {
    const d = await v1_3Database();
    driver = d;
    await migrate(d, upTo0009);
    const set = (column: string, value: string) =>
      d.run(`UPDATE students SET ${column} = ${value} WHERE id = 'e3'`);
    const values = () =>
      d.query("SELECT sex, category, paid_minutes FROM students WHERE id = 'e3'");

    await expect(set("sex", "'X'")).rejects.toThrow(/students_sex_check/);
    await expect(set("sex", "'f'")).rejects.toThrow(/students_sex_check/);
    await expect(set("category", "'teen'")).rejects.toThrow(/students_category_check/);
    await expect(set("paid_minutes", "120")).rejects.toThrow(/students_paid_minutes_check/);
    await expect(set("paid_minutes", "45")).rejects.toThrow(/students_paid_minutes_check/);

    await set("sex", "'F'");
    await set("category", "'adult'");
    await set("paid_minutes", "90");
    expect(await values()).toEqual([["F", "adult", 90]]);
    await set("sex", "'M'");
    await set("category", "'child'");
    await set("paid_minutes", "60");
    expect(await values()).toEqual([["M", "child", 60]]);
    await set("sex", "NULL");
    await set("category", "NULL");
    await set("paid_minutes", "NULL");
    expect(await values()).toEqual([[null, null, null]]);
  });

  it("garde la lecture seule des saisons archivées sur les nouvelles colonnes", async () => {
    const d = await v1_3Database();
    driver = d;
    await migrate(d, upTo0009);
    await expect(d.run("UPDATE students SET sex = 'F' WHERE id = 'e1'")).rejects.toThrow(
      /Saison archivée : lecture seule\./,
    );
  });
});

describe("migration 0010 : taille des groupes", () => {
  /** Base v1.3 (migrations 0000 à 0009) remplie, avant la mise à jour. */
  async function v1_3Database(): Promise<SqlDriver> {
    const d = await v1Database();
    await migrate(
      d,
      bundledMigrations.filter((m) => m.tag < "0010"),
    );
    return d;
  }

  it("donne 4 (enfants) et 6 (adultes) aux saisons existantes, sans toucher au reste", async () => {
    const d = await v1_3Database();
    driver = d;
    const seasonColumns = await columnsOf(d, "seasons");
    const before = {
      seasons: await dump(d, "seasons"),
      groups: await dump(d, "groups"),
      memberships: await dump(d, "group_students"),
      triggers: await triggers(d),
    };
    expect(before.seasons).toHaveLength(2);
    expect(before.memberships).toHaveLength(3);

    // Jusqu'à 0012 : 0013 recrée des déclencheurs (voir « migration 0013 »).
    expect(await migrate(d, UNTIL_0012)).toEqual([
      "0010_season_group_sizes",
      "0011_student_drop_sex",
      "0012_level_age_range",
    ]);

    expect(await dumpColumns(d, "seasons", seasonColumns)).toEqual(before.seasons);
    expect(await dump(d, "groups")).toEqual(before.groups);
    expect(await dump(d, "group_students")).toEqual(before.memberships);
    expect(await triggers(d)).toEqual(before.triggers);
    expect(
      await d.query("SELECT id, child_group_size, adult_group_size FROM seasons ORDER BY id"),
    ).toEqual([
      ["s1", 4, 6],
      ["s2", 4, 6],
    ]);
    expect(await d.query("PRAGMA foreign_key_check")).toEqual([]);
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);
  });

  it("n'accepte qu'un entier de 1 à 99 et garde la lecture seule des saisons archivées", async () => {
    const d = await v1_3Database();
    driver = d;
    await migrate(d);
    const set = (column: string, value: string) =>
      d.run(`UPDATE seasons SET ${column} = ${value} WHERE id = 's2'`);
    for (const column of ["child_group_size", "adult_group_size"]) {
      const check = new RegExp(`seasons_${column}_check`);
      await expect(set(column, "0")).rejects.toThrow(check);
      await expect(set(column, "100")).rejects.toThrow(check);
      await expect(set(column, "NULL")).rejects.toThrow(/NOT NULL/);
    }
    await set("child_group_size", "1");
    await set("adult_group_size", "99");
    expect(
      await d.query("SELECT child_group_size, adult_group_size FROM seasons WHERE id = 's2'"),
    ).toEqual([[1, 99]]);
    await expect(d.run("UPDATE seasons SET child_group_size = 5 WHERE id = 's1'")).rejects.toThrow(
      /Saison archivée : lecture seule\./,
    );
  });
});

describe("migration 0011 : retrait du sexe de l'élève", () => {
  /**
   * Base 1.2.0 (migrations 0000 à 0009) remplie, avec sexe, catégorie et plages renseignés :
   * la mise à jour applique 0010 puis 0011, comme depuis la version publiée.
   */
  async function v1_4Database(): Promise<SqlDriver> {
    const d = await v1Database();
    await migrate(
      d,
      bundledMigrations.filter((m) => m.tag < "0010"),
    );
    await d.batch([
      {
        sql: `INSERT INTO student_availabilities (id, student_id, weekday, start_time, end_time)
              VALUES ('p2', 'e2', 6, '09:00', '12:00'), ('p3', 'e3', 3, '14:00', '18:00')`,
      },
      {
        sql: "UPDATE students SET sex = 'F', category = 'child', paid_minutes = 90 WHERE id = 'e2'",
      },
      { sql: "UPDATE students SET sex = 'M', category = 'adult' WHERE id = 'e3'" },
    ]);
    return d;
  }

  it("retire la colonne sans toucher aux élèves, à leurs groupes, à leurs plages ni aux déclencheurs", async () => {
    const d = await v1_4Database();
    driver = d;
    const kept = (await columnsOf(d, "students")).filter((name) => name !== "sex");
    const before = {
      students: await dumpColumns(d, "students", kept),
      memberships: await dump(d, "group_students"),
      availabilities: await dump(d, "student_availabilities"),
      triggers: await triggers(d),
    };
    expect(await d.query("SELECT sex FROM students ORDER BY id")).toEqual([[null], ["F"], ["M"]]);
    expect(before.memberships).toHaveLength(3);
    expect(before.availabilities).toHaveLength(2);
    expect(before.triggers.map(([name]) => name)).toEqual(
      expect.arrayContaining(["students_archived_update", "group_students_archived_delete"]),
    );

    // Jusqu'à 0012 : 0013 recrée des déclencheurs (voir « migration 0013 »).
    expect(await migrate(d, UNTIL_0012)).toEqual([
      "0010_season_group_sizes",
      "0011_student_drop_sex",
      "0012_level_age_range",
    ]);

    expect(await columnsOf(d, "students")).toEqual(kept);
    expect(await dump(d, "students")).toEqual(before.students);
    expect(await dump(d, "group_students")).toEqual(before.memberships);
    expect(await dump(d, "student_availabilities")).toEqual(before.availabilities);
    expect(await triggers(d)).toEqual(before.triggers);
    const definition = await d.query(
      "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'students'",
    );
    expect(String(definition[0]?.[0])).toMatch(/paid_minutes/);
    expect(String(definition[0]?.[0])).not.toMatch(/sex/);
    expect(await d.query("PRAGMA foreign_key_check")).toEqual([]);
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);
  });

  it("garde les contrôles de catégorie et de durée payée, les cascades et la lecture seule", async () => {
    const d = await v1_4Database();
    driver = d;
    await migrate(d);
    const readOnly = /Saison archivée : lecture seule\./;
    await expect(d.run("UPDATE students SET category = 'teen' WHERE id = 'e3'")).rejects.toThrow(
      /students_category_check/,
    );
    await expect(d.run("UPDATE students SET paid_minutes = 45 WHERE id = 'e3'")).rejects.toThrow(
      /students_paid_minutes_check/,
    );
    await expect(d.run("UPDATE students SET first_name = 'Zoé' WHERE id = 'e1'")).rejects.toThrow(
      readOnly,
    );
    await expect(d.run("DELETE FROM group_students WHERE id = 'm1'")).rejects.toThrow(readOnly);
    // Supprimer un élève emporte toujours ses plages et sa composition.
    await d.run("DELETE FROM students WHERE id = 'e3'");
    expect(await d.query("SELECT id FROM student_availabilities")).toEqual([["p2"]]);
    expect(await d.query("SELECT id FROM group_students WHERE student_id = 'e3'")).toEqual([]);
  });
});

describe("migration 0012 : tranche d'âge des niveaux", () => {
  /** Base des migrations 0000 à 0011, remplie : niveaux utilisés par des groupes et des élèves. */
  async function v1_4Database(): Promise<SqlDriver> {
    const d = await v1Database();
    await migrate(
      d,
      bundledMigrations.filter((m) => m.tag < "0012"),
    );
    return d;
  }

  it("donne une tranche vide aux niveaux existants, sans toucher aux groupes ni aux élèves", async () => {
    const d = await v1_4Database();
    driver = d;
    const levelColumns = await columnsOf(d, "levels");
    const before = {
      levels: await dump(d, "levels"),
      groups: await dump(d, "groups"),
      students: await dump(d, "students"),
      memberships: await dump(d, "group_students"),
      triggers: await triggers(d),
    };
    // Les 5 niveaux du club et l'ancien niveau utilisé, archivé par 0008.
    expect(before.levels).toHaveLength(6);
    // Niveaux utilisés : une table recréée ôterait leur niveau aux groupes et aux élèves.
    expect(await d.query("SELECT count(*) FROM groups WHERE level_id IS NOT NULL")).toEqual([[2]]);

    expect(await migrate(d, UNTIL_0012)).toEqual(["0012_level_age_range"]);

    expect(await dumpColumns(d, "levels", levelColumns)).toEqual(before.levels);
    expect(await d.query("SELECT min_age, max_age FROM levels")).toEqual(
      before.levels.map(() => [null, null]),
    );
    expect(await dump(d, "groups")).toEqual(before.groups);
    expect(await dump(d, "students")).toEqual(before.students);
    expect(await dump(d, "group_students")).toEqual(before.memberships);
    expect(await triggers(d)).toEqual(before.triggers);
    expect(await d.query("PRAGMA foreign_key_check")).toEqual([]);
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);
  });

  it("refuse une tranche dont le minimum dépasse le maximum, comme celle du groupe", async () => {
    const d = await v1_4Database();
    driver = d;
    await migrate(d);
    const [[id]] = (await d.query("SELECT id FROM levels ORDER BY sort_order")) as [[string]];
    const set = (minAge: string, maxAge: string) =>
      d.run(`UPDATE levels SET min_age = ${minAge}, max_age = ${maxAge} WHERE id = ?`, [id]);
    await expect(set("5", "4")).rejects.toThrow(/levels_age_range_check/);
    await set("NULL", "4");
    await set("18", "NULL");
    await set("3", "4");
    expect(await d.query("SELECT min_age, max_age FROM levels WHERE id = ?", [id])).toEqual([
      [3, 4],
    ]);
  });
});

describe("migration 0013 : suppression d'une saison", () => {
  const readOnly = /Saison archivée : lecture seule\./;

  /**
   * Base 1.4.0 (migrations 0000 à 0012), remplie en 1.4.0 : données v1.0 (2025-2026 terminée,
   * 2026-2027 en cours), plus, dans la saison terminée, un court, un moniteur (plage et
   * indisponibilité datée), un cours en deux versions, un changement d'une semaine précise, une
   * fermeture et une plage d'élève.
   */
  async function v1_4Database(): Promise<SqlDriver> {
    const d = await openSqlJsDriver();
    await migrate(d, UNTIL_0012);
    const [[level]] = (await d.query("SELECT id FROM levels ORDER BY sort_order")) as [[string]];
    await d.batch(
      v1Data(level, [
        { sql: "INSERT INTO courts (id, season_id, name) VALUES ('c1', 's1', 'Court 1')" },
        {
          sql: `INSERT INTO instructors (id, season_id, last_name, first_name, color, initials)
                VALUES ('i1', 's1', 'Martin', 'Julie', '#1D4ED8', 'JM')`,
        },
        {
          sql: `INSERT INTO instructor_availabilities (id, instructor_id, weekday, start_time, end_time)
                VALUES ('a1', 'i1', 1, '16:00', '21:00')`,
        },
        {
          sql: `INSERT INTO instructor_unavailabilities (id, instructor_id, starts_at, ends_at)
                VALUES ('u1', 'i1', '2025-11-02T00:00', '2025-11-03T00:00')`,
        },
        {
          sql: `INSERT INTO lessons (id, season_id, weekday, start_time, duration_minutes, court_id,
                  group_id, instructor_id, effective_from, effective_to, previous_lesson_id)
                VALUES ('l1', 's1', 1, '17:00', 60, 'c1', 'g1', 'i1', '2025-09-01', '2026-01-04', NULL),
                       ('l2', 's1', 2, '17:00', 60, 'c1', 'g1', 'i1', '2026-01-05', NULL, 'l1')`,
        },
        {
          sql: `INSERT INTO lesson_exceptions (id, season_id, kind, lesson_id, occurrence_date,
                  cancellation_reason)
                VALUES ('x1', 's1', 'cancellation', 'l2', '2026-01-12', 'rain')`,
        },
        {
          sql: `INSERT INTO closures (id, season_id, label, start_date, end_date)
                VALUES ('f1', 's1', 'Noël', '2025-12-20', '2026-01-04')`,
        },
        {
          sql: `INSERT INTO student_availabilities (id, student_id, weekday, start_time, end_time)
                VALUES ('p1', 'e1', 3, '14:00', '18:00')`,
        },
      ]),
    );
    return d;
  }

  /** Tables rattachées à une saison, et la table des niveaux. */
  const TABLES = [
    "seasons",
    "courts",
    "instructors",
    "instructor_availabilities",
    "instructor_unavailabilities",
    "groups",
    "students",
    "student_availabilities",
    "group_students",
    "lessons",
    "lesson_exceptions",
    "closures",
    "levels",
  ];
  const dumpAll = async (d: SqlDriver): Promise<Record<string, SqlRow[]>> =>
    Object.fromEntries(await Promise.all(TABLES.map(async (t) => [t, await dump(d, t)])));
  const count = async (d: SqlDriver, table: string) =>
    ((await d.query(`SELECT count(*) FROM ${table}`)) as [[number]])[0][0];

  it("ajoute la table vide sans toucher aux données ni aux déclencheurs d'insertion", async () => {
    const d = await v1_4Database();
    driver = d;
    const before = { data: await dumpAll(d), triggers: await triggers(d) };
    expect(before.data.lessons).toHaveLength(2);

    expect(await migrate(d)).toEqual(["0013_season_deletions"]);

    expect(await dumpAll(d)).toEqual(before.data);
    expect(await d.query("SELECT count(*) FROM season_deletions")).toEqual([[0]]);
    const after = await triggers(d);
    // Mêmes déclencheurs ; seuls ceux de suppression, et ceux de modification des saisons et
    // des cours, changent de définition.
    expect(after.map(([name]) => name)).toEqual(before.triggers.map(([name]) => name));
    const changed = after
      .filter(([name, sql]) => before.triggers.find(([n]) => n === name)?.[1] !== sql)
      .map(([name]) => String(name));
    expect(changed.sort()).toEqual(
      [
        "closures_archived_delete",
        "courts_archived_delete",
        "group_students_archived_delete",
        "groups_archived_delete",
        "instructor_availabilities_archived_delete",
        "instructor_unavailabilities_archived_delete",
        "instructors_archived_delete",
        "lesson_exceptions_archived_delete",
        "lessons_archived_delete",
        "lessons_archived_update",
        "seasons_archived_delete",
        "seasons_archived_update",
        "student_availabilities_archived_delete",
        "students_archived_delete",
      ].sort(),
    );
    expect(await d.query("PRAGMA foreign_key_check")).toEqual([]);
    expect(await d.query("PRAGMA integrity_check")).toEqual([["ok"]]);
  });

  it("une saison terminée reste protégée hors suppression", async () => {
    const d = await v1_4Database();
    driver = d;
    await migrate(d);
    const before = await dumpAll(d);

    // Ni suppression de la saison ni de ses lignes.
    for (const statement of [
      "DELETE FROM seasons WHERE id = 's1'",
      "DELETE FROM courts WHERE id = 'c1'",
      "DELETE FROM instructors WHERE id = 'i1'",
      "DELETE FROM instructor_availabilities WHERE id = 'a1'",
      "DELETE FROM instructor_unavailabilities WHERE id = 'u1'",
      "DELETE FROM groups WHERE id = 'g1'",
      "DELETE FROM students WHERE id = 'e1'",
      "DELETE FROM student_availabilities WHERE id = 'p1'",
      "DELETE FROM group_students WHERE id = 'm1'",
      "DELETE FROM lesson_exceptions WHERE id = 'x1'",
      "DELETE FROM lessons WHERE id = 'l2'",
      "DELETE FROM closures WHERE id = 'f1'",
      "UPDATE lessons SET previous_lesson_id = NULL WHERE id = 'l2'",
    ]) {
      await expect(d.run(statement), statement).rejects.toThrow(readOnly);
    }
    // Pas de remise en cours, même sans autre saison en cours (index unique hors de cause).
    await d.run("DELETE FROM seasons WHERE id = 's2'");
    await expect(d.run("UPDATE seasons SET status = 'active' WHERE id = 's1'")).rejects.toThrow(
      readOnly,
    );
    // La suppression d'une autre saison n'ouvre que le passage « en cours » de celle-ci,
    // sans autre changement, et ne permet pas d'en supprimer les lignes.
    await expect(
      d.batch([
        { sql: "INSERT INTO season_deletions (id, season_id) VALUES ('d1', 's2')" },
        { sql: "UPDATE seasons SET status = 'active', name = 'Autre' WHERE id = 's1'" },
      ]),
    ).rejects.toThrow(readOnly);
    await expect(
      d.batch([
        { sql: "INSERT INTO season_deletions (id, season_id) VALUES ('d1', 's2')" },
        { sql: "UPDATE seasons SET name = 'Autre' WHERE id = 's1'" },
      ]),
    ).rejects.toThrow(readOnly);
    await expect(
      d.batch([
        { sql: "INSERT INTO season_deletions (id, season_id) VALUES ('d1', 's2')" },
        { sql: "DELETE FROM students WHERE id = 'e1'" },
      ]),
    ).rejects.toThrow(readOnly);
    // Pendant sa propre suppression, un cours n'admet que la version précédente vidée.
    await expect(
      d.batch([
        { sql: "INSERT INTO season_deletions (id, season_id) VALUES ('d1', 's1')" },
        { sql: "UPDATE lessons SET previous_lesson_id = NULL, note = 'x' WHERE id = 'l2'" },
      ]),
    ).rejects.toThrow(readOnly);
    await expect(
      d.batch([
        { sql: "INSERT INTO season_deletions (id, season_id) VALUES ('d1', 's1')" },
        { sql: "UPDATE lessons SET weekday = 3 WHERE id = 'l1'" },
      ]),
    ).rejects.toThrow(readOnly);
    // Refus annulés en bloc : rien n'a changé, hormis la saison en cours supprimée.
    const after = await dumpAll(d);
    expect(after).toEqual({
      ...before,
      seasons: before.seasons?.filter(([id]) => id === "s1"),
      groups: before.groups?.filter(([id]) => id === "g1"),
      students: before.students?.filter(([id]) => id === "e1"),
      group_students: before.group_students?.filter(([id]) => id === "m1"),
    });
    expect(await count(d, "season_deletions")).toBe(0);
  });

  it("autorise la suppression d'une saison inscrite et la remise en cours de la précédente", async () => {
    const d = await v1_4Database();
    driver = d;
    await migrate(d);
    const levels = await dump(d, "levels");

    // Saison en cours supprimée, saison terminée remise en cours, en une transaction.
    await d.batch([
      { sql: "INSERT INTO season_deletions (id, season_id) VALUES ('d1', 's2')" },
      { sql: "DELETE FROM lesson_exceptions WHERE season_id = 's2'" },
      { sql: "DELETE FROM lessons WHERE season_id = 's2'" },
      { sql: "DELETE FROM seasons WHERE id = 's2'" },
      { sql: "UPDATE seasons SET status = 'active' WHERE id = 's1'" },
      { sql: "DELETE FROM season_deletions WHERE id = 'd1'" },
    ]);
    expect(await d.query("SELECT id, status FROM seasons")).toEqual([["s1", "active"]]);
    expect(await d.query("SELECT id FROM students ORDER BY id")).toEqual([["e1"]]);
    // De nouveau en cours : modifiable.
    await d.run("UPDATE seasons SET name = '2025-2026 bis' WHERE id = 's1'");
    await d.run("UPDATE seasons SET status = 'archived' WHERE id = 's1'");

    // Saison terminée supprimée : changements d'une semaine précise, cours (version
    // précédente vidée en chemin), puis la saison et tout le reste en cascade.
    await d.batch([
      { sql: "INSERT INTO season_deletions (id, season_id) VALUES ('d2', 's1')" },
      { sql: "DELETE FROM lesson_exceptions WHERE season_id = 's1'" },
      { sql: "DELETE FROM lessons WHERE season_id = 's1'" },
      { sql: "DELETE FROM seasons WHERE id = 's1'" },
      { sql: "DELETE FROM season_deletions WHERE id = 'd2'" },
    ]);
    for (const table of TABLES.filter((t) => t !== "levels")) {
      expect(await count(d, table), table).toBe(0);
    }
    expect(await dump(d, "levels")).toEqual(levels);
    expect(await count(d, "season_deletions")).toBe(0);
  });
});
