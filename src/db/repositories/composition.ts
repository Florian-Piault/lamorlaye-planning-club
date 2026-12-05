/**
 * Données de la composition proposée des groupes (docs/SPECS.md §7 ter, §8) :
 * lecture de l'entrée du moteur, et création en une seule transaction des
 * groupes retenus par le responsable.
 */
import { and, asc, count, eq, inArray, notExists, sql } from "drizzle-orm";
import type { WeeklySlot } from "@/domain/availability";
import type { CompositionInput } from "@/domain/composition";
import { timeToMinutes } from "@/domain/time";
import type { Db } from "../client";
import { groupStudents, students } from "../schema";
import { insertGroup } from "./groups";
import { listInstructors } from "./instructors";
import { listLevels } from "./levels";
import { getSeason } from "./seasons";
import { listSeasonStudentAvailabilities } from "./students";

/** Élèves de la saison inscrits dans aucun groupe. */
const withoutGroup = (db: Db, seasonId: string) =>
  and(
    eq(students.seasonId, seasonId),
    notExists(
      db
        .select({ id: groupStudents.id })
        .from(groupStudents)
        .where(eq(groupStudents.studentId, students.id)),
    ),
  );

/** Nombre d'élèves de la saison sans groupe (encart de l'onglet Groupes). */
export async function countStudentsWithoutGroup(db: Db, seasonId: string): Promise<number> {
  const [row] = await db.select({ n: count() }).from(students).where(withoutGroup(db, seasonId));
  return row?.n ?? 0;
}

/**
 * Entrée du moteur de composition pour la saison : élèves sans groupe et leurs
 * plages, niveaux (archivés compris, ordre du référentiel), moniteurs actifs et
 * leurs plages, jours affichés, amplitude, début de la saison et taille des groupes.
 * La saison est relue : ses réglages sont ceux de la base au moment de composer.
 */
export async function loadCompositionInput(db: Db, seasonId: string): Promise<CompositionInput> {
  const [season, rows, slots, levels, instructors] = await Promise.all([
    getSeason(db, seasonId),
    db
      .select()
      .from(students)
      .where(withoutGroup(db, seasonId))
      .orderBy(asc(students.lastName), asc(students.firstName)),
    listSeasonStudentAvailabilities(db, seasonId),
    listLevels(db),
    listInstructors(db, seasonId),
  ]);
  if (!season) throw new Error("Saison introuvable.");
  const slotsOf = new Map<string, WeeklySlot[]>();
  for (const { studentId, weekday, startTime, endTime } of slots) {
    const list = slotsOf.get(studentId) ?? [];
    list.push({ weekday, startTime, endTime });
    slotsOf.set(studentId, list);
  }
  return {
    students: rows.map((s) => ({
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      levelId: s.levelId,
      paidMinutes: s.paidMinutes,
      category: s.category,
      birthDate: s.birthDate,
      availabilities: slotsOf.get(s.id) ?? [],
    })),
    levels: levels.map((l) => ({ id: l.id, label: l.label, minAge: l.minAge, maxAge: l.maxAge })),
    instructors: instructors
      .filter((i) => i.active)
      .map((i) => ({
        id: i.id,
        availabilities: i.availabilities.map(({ weekday, startTime, endTime }) => ({
          weekday,
          startTime,
          endTime,
        })),
      })),
    weekdays: season.displayedDays,
    dayStart: timeToMinutes(season.displayStartTime),
    dayEnd: timeToMinutes(season.displayEndTime),
    seasonStartDate: season.startDate,
    groupSizes: { child: season.childGroupSize, adult: season.adultGroupSize },
  };
}

/** Groupe retenu dans la fenêtre « Composer les groupes ». */
export interface ComposedGroupInput {
  name: string;
  levelId: string | null;
  /** Tranche du niveau. */
  minAge: number | null;
  maxAge: number | null;
  /** Taille visée. */
  maxSize: number;
  studentIds: readonly string[];
}

/**
 * Élèves de la proposition qui ne sont plus sans groupe : inscrits dans un
 * groupe ou supprimés depuis la lecture (autre fenêtre, autre instance).
 */
export class CompositionOutdatedError extends Error {
  constructor(readonly count: number) {
    super(
      `${count > 1 ? `${count} élèves ont été inscrits dans un groupe ou supprimés` : "1 élève a été inscrit dans un groupe ou supprimé"} depuis la proposition. Fermez la fenêtre et composez de nouveau.`,
    );
    this.name = "CompositionOutdatedError";
  }
}

/**
 * Inscription d'un élève de la proposition, s'il est toujours un élève sans
 * groupe de la saison ; sinon l'identifiant d'élève est nul, et la contrainte
 * `NOT NULL` fait échouer toute la transaction.
 */
function insertProposedMember(db: Db, seasonId: string, groupId: string, studentId: string) {
  return db.run(sql`insert into ${groupStudents} (id, group_id, student_id)
    select ${crypto.randomUUID()}, ${groupId}, (
      select s.id from ${students} s
      where s.id = ${studentId} and s.season_id = ${seasonId}
        and not exists (select 1 from ${groupStudents} gs where gs.student_id = s.id)
    )`);
}

/** Nombre d'élèves, parmi `ids`, qui ne sont plus des élèves sans groupe de la saison. */
async function countOutdated(db: Db, seasonId: string, ids: readonly string[]): Promise<number> {
  if (ids.length === 0) return 0;
  const still = await db
    .select({ id: students.id })
    .from(students)
    .where(and(withoutGroup(db, seasonId), inArray(students.id, [...ids])));
  return ids.length - still.length;
}

/**
 * Crée les groupes et inscrit leurs élèves en une seule transaction : en cas
 * d'échec, rien n'est écrit. Un élève qui n'est plus sans groupe (inscrit ou
 * supprimé entre-temps) fait échouer la création (`CompositionOutdatedError`).
 * Renvoie les identifiants des groupes créés.
 */
export async function createComposedGroups(
  db: Db,
  seasonId: string,
  composed: readonly ComposedGroupInput[],
): Promise<string[]> {
  const ids = composed.map(() => crypto.randomUUID());
  const queries = composed.flatMap((group, i) => {
    const id = ids[i] as string;
    return [
      insertGroup(db, id, seasonId, {
        name: group.name,
        levelId: group.levelId,
        minAge: group.minAge,
        maxAge: group.maxAge,
        maxSize: group.maxSize,
        active: true,
      }),
      ...group.studentIds.map((studentId) => insertProposedMember(db, seasonId, id, studentId)),
    ];
  });
  const [first, ...rest] = queries;
  if (!first) return ids;
  try {
    await db.batch([first, ...rest]);
  } catch (error) {
    const outdated = await countOutdated(
      db,
      seasonId,
      composed.flatMap((g) => g.studentIds),
    ).catch(() => 0);
    if (outdated > 0) throw new CompositionOutdatedError(outdated);
    throw error;
  }
  return ids;
}
