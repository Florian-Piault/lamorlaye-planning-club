/**
 * Outils des tests de bout en bout (Playwright), chargés dans la page par le
 * serveur Vite (`import("/src/test/e2e.ts")`) : ils partagent la base sql.js
 * en mémoire de l'application ouverte. Jamais importés par l'application.
 */
import { eq } from "drizzle-orm";
import { openAppDatabase } from "@/db";
import { createCourt, listCourts, updateCourt } from "@/db/repositories/courts";
import { loadPlanningState, persistCommand } from "@/db/repositories/planning";
import { getActiveSeason, listSeasons } from "@/db/repositories/seasons";
import {
  closures,
  courts,
  groupStudents,
  groups,
  instructorAvailabilities,
  instructors,
  instructorUnavailabilities,
  lessonExceptions,
  lessons,
  levels,
  type PaidDuration,
  type StudentCategory,
  seasons,
  studentAvailabilities,
  students,
} from "@/db/schema";
import { createClosure, emptyPlanningState } from "@/domain/commands";
import { errorMessage } from "@/hooks/useLoader";
import { seedVolumeData, TARGET_VOLUME, VOLUME_STUDENT_SLOTS } from "./volumetry";

export interface SeedInstructor {
  firstName: string;
  lastName: string;
  initials: string;
  color: string;
  /** Plages `[jour, "HH:MM", "HH:MM"]`. */
  availability: [number, string, string][];
}

export interface SeedGroup {
  name: string;
  /** Effectif maximum (facultatif : sans limite s'il est absent). */
  maxSize?: number;
  /** Tranche d'âge (facultative). */
  minAge?: number;
  maxAge?: number;
  /** Niveau (libellé du référentiel, facultatif). */
  level?: string;
  /** Groupe archivé si `false` (par défaut : actif). */
  active?: boolean;
  /** Élèves (prénoms) ; un même prénom dans deux groupes désigne le même élève. */
  students: string[];
}

export interface SeedStudentDetails {
  category?: StudentCategory;
  paidMinutes?: PaidDuration;
  /** Date de naissance `AAAA-MM-JJ`. */
  birthDate?: string;
  /** Niveau (libellé du référentiel). */
  level?: string;
}

export interface SeedLesson {
  weekday: number;
  startTime: string;
  durationMinutes: number;
  court: string;
  group: string;
  instructor: string;
  /** Dates d'effet (par défaut : toute la saison). */
  effectiveFrom?: string;
  effectiveTo?: string;
}

export interface SeedPlanning {
  courts: { name: string; kind: "indoor" | "outdoor" }[];
  instructors: SeedInstructor[];
  groups: SeedGroup[];
  /** Élèves (prénoms) inscrits dans aucun groupe. */
  studentsWithoutGroup?: string[];
  lessons: SeedLesson[];
  /**
   * Plages de disponibilité des élèves, par prénom : `[jour, "HH:MM", "HH:MM"]`.
   * Un élève absent de la liste n'a aucune plage (disponible partout).
   */
  studentAvailability?: Record<string, [number, string, string][]>;
  /** Tranche d'âge des niveaux du référentiel, par libellé (sans tranche par défaut). */
  levelRanges?: Record<string, { minAge?: number; maxAge?: number }>;
  /** Taille des groupes de la saison (par défaut : celle de la fiche, 4 et 6). */
  groupSizes?: { child?: number; adult?: number };
  /** Catégorie et durée payée des élèves, par prénom (non renseignés par défaut). */
  studentDetails?: Record<string, SeedStudentDetails>;
  /** Périodes de fermeture (bornes incluses). */
  closures?: { label: string; startDate: string; endDate: string }[];
  /** Indisponibilités datées (`AAAA-MM-JJTHH:MM`, fin exclue). */
  unavailabilities?: { instructor: string; startsAt: string; endsAt: string; reason?: string }[];
  /**
   * Exceptions sur les séances du premier cours du groupe `group` à la date
   * `occurrenceDate` : annulation (pluie), remplacement par `instructor` ou
   * modification (`date`, `startTime`, `durationMinutes`, `court` : nouvelles
   * valeurs, les autres restent celles du cours).
   */
  exceptions?: {
    kind: "cancellation" | "replacement" | "modification";
    group: string;
    occurrenceDate: string;
    instructor?: string;
    date?: string;
    startTime?: string;
    durationMinutes?: number;
    court?: string;
  }[];
  /** Cours ponctuels (sans cours de la semaine type), pour le groupe `group`. */
  oneOffs?: {
    group: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    court: string;
    instructor: string;
  }[];
}

async function activeSeason() {
  const { db } = await openAppDatabase();
  const season = await getActiveSeason(db);
  if (!season) throw new Error("Aucune saison active : créez-la d'abord.");
  return { db, season };
}

/** Saison désignée par son nom, ou saison active. */
async function seasonNamed(name?: string) {
  if (!name) return activeSeason();
  const { db } = await openAppDatabase();
  const season = (await listSeasons(db)).find((s) => s.name === name);
  if (!season) throw new Error(`Saison inconnue : ${name}`);
  return { db, season };
}

/**
 * Tente d'écrire dans une saison sans passer par l'interface (repositories et
 * persistance des commandes) ; renvoie le message de chaque refus, ou « ok ».
 */
export async function tryWritingSeason(name: string): Promise<string[]> {
  const { db, season } = await seasonNamed(name);
  const [court] = await listCourts(db, season.id);
  const attempts: (() => Promise<unknown>)[] = [
    () => createCourt(db, season.id, { name: "Intrus", kind: "indoor", active: true }),
    () => updateCourt(db, court?.id ?? "", { name: "Renommé", kind: "indoor", active: true }),
    () =>
      persistCommand(
        db,
        createClosure(emptyPlanningState, {
          seasonId: season.id,
          label: "Intruse",
          startDate: season.startDate,
          endDate: season.startDate,
        }),
      ),
  ];
  const results: string[] = [];
  for (const attempt of attempts) {
    try {
      await attempt();
      results.push("ok");
    } catch (error) {
      results.push(errorMessage(error));
    }
  }
  return results;
}

/**
 * Archive la saison active en base, à l'insu de l'écran ouvert : ses écritures
 * suivantes sont refusées par la base (échec d'enregistrement simulé).
 */
export async function archiveActiveSeason(): Promise<void> {
  const { db, season } = await activeSeason();
  await db.update(seasons).set({ status: "archived" }).where(eq(seasons.id, season.id));
}

/**
 * Fait échouer (ou réussir à nouveau, `fail = false`) toute suppression de
 * saison en base : échec d'enregistrement simulé de « Supprimer la saison ».
 */
export async function failSeasonDeletions(fail: boolean): Promise<void> {
  const { driver } = await openAppDatabase();
  await driver.run(
    fail
      ? `CREATE TRIGGER e2e_season_deletion_fails BEFORE INSERT ON season_deletions
         BEGIN SELECT RAISE(ABORT, 'Suppression refusée (test).'); END`
      : "DROP TRIGGER e2e_season_deletion_fails",
  );
}

/**
 * Ralentit les écritures groupées de l'application (`db.batch`, dont celle des
 * plages d'un élève) : un geste fait pendant une écriture en cours.
 */
export async function slowDownBatches(ms: number): Promise<void> {
  const { db } = await openAppDatabase();
  const batch = db.batch.bind(db);
  const slow = async (queries: Parameters<typeof batch>[0]) => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    return batch(queries);
  };
  Object.assign(db, { batch: slow });
}

/**
 * Club à la volumétrie cible (§11.5) dans la saison active : 10 courts,
 * 20 moniteurs, 60 groupes, 500 élèves, 150 cours (tests de charge).
 */
export async function seedVolume(
  options: { studentAvailability?: boolean } = {},
): Promise<{ firstGroup: string; lessons: number }> {
  const { db, season } = await activeSeason();
  const data = await seedVolumeData(db, season.id);
  if (options.studentAvailability) {
    // L'élève de rang i est dans le groupe i mod 60 : le profil suit le rang
    // dans le groupe (i / 60), pour que chaque groupe mélange les profils.
    const rows = data.students.flatMap((student, i) =>
      (
        VOLUME_STUDENT_SLOTS[Math.floor(i / TARGET_VOLUME.groups) % VOLUME_STUDENT_SLOTS.length] ??
        []
      ).map(([weekday, startTime, endTime]) => ({
        studentId: student.id,
        weekday,
        startTime,
        endTime,
      })),
    );
    for (let i = 0; i < rows.length; i += 200) {
      await db.insert(studentAvailabilities).values(rows.slice(i, i + 200));
    }
  }
  return { firstGroup: data.groups[0]?.name ?? "", lessons: data.lessons.length };
}

/** Insère les référentiels et les cours dans la saison active. */
export async function seedPlanning(spec: SeedPlanning): Promise<void> {
  const { db, season } = await activeSeason();
  const ids = new Map<string, string>();
  const id = (key: string) => {
    const value = ids.get(key);
    if (!value) throw new Error(`Référence inconnue : ${key}`);
    return value;
  };
  for (const [i, court] of spec.courts.entries()) {
    const courtId = crypto.randomUUID();
    ids.set(`court:${court.name}`, courtId);
    await db.insert(courts).values({ id: courtId, seasonId: season.id, ...court, sortOrder: i });
  }
  for (const instructor of spec.instructors) {
    const instructorId = crypto.randomUUID();
    ids.set(`instructor:${instructor.firstName}`, instructorId);
    await db.insert(instructors).values({
      id: instructorId,
      seasonId: season.id,
      firstName: instructor.firstName,
      lastName: instructor.lastName,
      initials: instructor.initials,
      color: instructor.color,
    });
    for (const [weekday, startTime, endTime] of instructor.availability) {
      await db
        .insert(instructorAvailabilities)
        .values({ instructorId, weekday, startTime, endTime });
    }
  }
  if (spec.groupSizes) {
    await db
      .update(seasons)
      .set({
        childGroupSize: spec.groupSizes.child ?? season.childGroupSize,
        adultGroupSize: spec.groupSizes.adult ?? season.adultGroupSize,
      })
      .where(eq(seasons.id, season.id));
  }
  const levelIds = new Map(
    (await db.select({ id: levels.id, label: levels.label }).from(levels)).map((l) => [
      l.label,
      l.id,
    ]),
  );
  const levelIdOf = (label: string) => {
    const levelId = levelIds.get(label);
    if (!levelId) throw new Error(`Niveau inconnu : ${label}`);
    return levelId;
  };
  for (const [label, range] of Object.entries(spec.levelRanges ?? {})) {
    await db
      .update(levels)
      .set({ minAge: range.minAge ?? null, maxAge: range.maxAge ?? null })
      .where(eq(levels.id, levelIdOf(label)));
  }
  for (const group of spec.groups) {
    const groupId = crypto.randomUUID();
    ids.set(`group:${group.name}`, groupId);
    await db.insert(groups).values({
      id: groupId,
      seasonId: season.id,
      name: group.name,
      maxSize: group.maxSize ?? null,
      minAge: group.minAge ?? null,
      maxAge: group.maxAge ?? null,
      levelId: group.level ? levelIdOf(group.level) : null,
      active: group.active ?? true,
    });
    for (const firstName of group.students) {
      if (!ids.has(`student:${firstName}`)) {
        const studentId = crypto.randomUUID();
        ids.set(`student:${firstName}`, studentId);
        const details = spec.studentDetails?.[firstName];
        await db.insert(students).values({
          id: studentId,
          seasonId: season.id,
          firstName,
          lastName: "Test",
          phone: "0600000000",
          category: details?.category ?? null,
          paidMinutes: details?.paidMinutes ?? null,
          birthDate: details?.birthDate ?? null,
          levelId: details?.level ? levelIdOf(details.level) : null,
        });
      }
      await db.insert(groupStudents).values({ groupId, studentId: id(`student:${firstName}`) });
    }
  }
  for (const firstName of spec.studentsWithoutGroup ?? []) {
    if (ids.has(`student:${firstName}`))
      throw new Error(`Élève déjà dans un groupe : ${firstName}`);
    const studentId = crypto.randomUUID();
    ids.set(`student:${firstName}`, studentId);
    const details = spec.studentDetails?.[firstName];
    await db.insert(students).values({
      id: studentId,
      seasonId: season.id,
      firstName,
      lastName: "Test",
      phone: "0600000000",
      category: details?.category ?? null,
      paidMinutes: details?.paidMinutes ?? null,
      birthDate: details?.birthDate ?? null,
      levelId: details?.level ? levelIdOf(details.level) : null,
    });
  }
  for (const [firstName, slots] of Object.entries(spec.studentAvailability ?? {})) {
    const studentId = id(`student:${firstName}`);
    for (const [weekday, startTime, endTime] of slots) {
      await db.insert(studentAvailabilities).values({ studentId, weekday, startTime, endTime });
    }
  }
  const rows = spec.lessons.map((lesson) => ({
    id: crypto.randomUUID(),
    seasonId: season.id,
    weekday: lesson.weekday,
    startTime: lesson.startTime,
    durationMinutes: lesson.durationMinutes,
    courtId: id(`court:${lesson.court}`),
    groupId: id(`group:${lesson.group}`),
    instructorId: id(`instructor:${lesson.instructor}`),
    effectiveFrom: lesson.effectiveFrom ?? season.startDate,
    effectiveTo: lesson.effectiveTo ?? null,
  }));
  for (let i = 0; i < rows.length; i += 50) {
    await db.insert(lessons).values(rows.slice(i, i + 50));
  }
  for (const closure of spec.closures ?? []) {
    await db.insert(closures).values({ id: crypto.randomUUID(), seasonId: season.id, ...closure });
  }
  for (const u of spec.unavailabilities ?? []) {
    await db.insert(instructorUnavailabilities).values({
      id: crypto.randomUUID(),
      instructorId: id(`instructor:${u.instructor}`),
      startsAt: u.startsAt,
      endsAt: u.endsAt,
      reason: u.reason ?? null,
    });
  }
  for (const e of spec.exceptions ?? []) {
    const lesson = rows.find((l) => l.groupId === id(`group:${e.group}`));
    if (!lesson) throw new Error(`Aucun cours pour le groupe ${e.group}`);
    await db.insert(lessonExceptions).values({
      id: crypto.randomUUID(),
      seasonId: season.id,
      kind: e.kind,
      lessonId: lesson.id,
      occurrenceDate: e.occurrenceDate,
      instructorId: e.instructor ? id(`instructor:${e.instructor}`) : null,
      cancellationReason: e.kind === "cancellation" ? "rain" : null,
      date: e.date ?? null,
      startTime: e.startTime ?? null,
      durationMinutes: e.durationMinutes ?? null,
      courtId: e.court ? id(`court:${e.court}`) : null,
    });
  }
  for (const o of spec.oneOffs ?? []) {
    await db.insert(lessonExceptions).values({
      id: crypto.randomUUID(),
      seasonId: season.id,
      kind: "one_off",
      date: o.date,
      startTime: o.startTime,
      durationMinutes: o.durationMinutes,
      courtId: id(`court:${o.court}`),
      instructorId: id(`instructor:${o.instructor}`),
      groupId: id(`group:${o.group}`),
    });
  }
}

/** Planning enregistré en base, avec les noms des référentiels (vérification des exceptions). */
export async function readPlanning(): Promise<{
  lessons: {
    group: string;
    instructor: string;
    weekday: number;
    startTime: string;
    durationMinutes: number;
    effectiveFrom: string;
    effectiveTo: string | null;
  }[];
  exceptions: {
    kind: string;
    occurrenceDate: string | null;
    date: string | null;
    startTime: string | null;
    durationMinutes: number | null;
    instructor: string | null;
    group: string | null;
    cancellationReason: string | null;
  }[];
  closures: { label: string; startDate: string; endDate: string }[];
}> {
  const { db, season } = await activeSeason();
  const state = await loadPlanningState(db, season.id);
  const [instructorRows, groupRows] = await Promise.all([
    db.select().from(instructors),
    db.select().from(groups),
  ]);
  const instructor = (id: string | null) =>
    id ? (instructorRows.find((r) => r.id === id)?.firstName ?? "?") : null;
  const group = (id: string | null) =>
    id ? (groupRows.find((r) => r.id === id)?.name ?? "?") : null;
  return {
    lessons: state.lessons
      .map((l) => ({
        group: group(l.groupId) as string,
        instructor: instructor(l.instructorId) as string,
        weekday: l.weekday,
        startTime: l.startTime,
        durationMinutes: l.durationMinutes,
        effectiveFrom: l.effectiveFrom,
        effectiveTo: l.effectiveTo,
      }))
      .sort(
        (a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom) || a.group.localeCompare(b.group),
      ),
    exceptions: state.exceptions
      .map((e) => ({
        kind: e.kind,
        occurrenceDate: e.occurrenceDate,
        date: e.date,
        startTime: e.startTime,
        durationMinutes: e.durationMinutes,
        instructor: instructor(e.instructorId),
        group: group(e.groupId),
        cancellationReason: e.cancellationReason,
      }))
      .sort((a, b) =>
        (a.date ?? a.occurrenceDate ?? "").localeCompare(b.date ?? b.occurrenceDate ?? ""),
      ),
    closures: state.closures.map((c) => ({
      label: c.label,
      startDate: c.startDate,
      endDate: c.endDate,
    })),
  };
}

/** Cours enregistrés en base (lecture directe, pour vérifier la persistance), saison active par défaut. */
export async function readLessons(seasonName?: string): Promise<
  {
    group: string;
    instructor: string;
    court: string;
    weekday: number;
    startTime: string;
    durationMinutes: number;
  }[]
> {
  const { db, season } = await seasonNamed(seasonName);
  const state = await loadPlanningState(db, season.id);
  const [courtRows, instructorRows, groupRows] = await Promise.all([
    db.select().from(courts),
    db.select().from(instructors),
    db.select().from(groups),
  ]);
  const name = (rows: { id: string; name?: string; firstName?: string }[], id: string) => {
    const row = rows.find((r) => r.id === id);
    return row?.name ?? row?.firstName ?? "?";
  };
  return state.lessons
    .map((l) => ({
      group: name(groupRows, l.groupId),
      instructor: name(instructorRows, l.instructorId),
      court: name(courtRows, l.courtId),
      weekday: l.weekday,
      startTime: l.startTime,
      durationMinutes: l.durationMinutes,
    }))
    .sort(
      (a, b) =>
        a.weekday - b.weekday ||
        a.startTime.localeCompare(b.startTime) ||
        a.court.localeCompare(b.court) ||
        a.group.localeCompare(b.group),
    );
}

/**
 * Groupes de la saison active relus en base, avec leur niveau, leur tranche,
 * leur maximum et leurs élèves (niveau, durée payée, catégorie, date de
 * naissance et plages) : vérification d'une composition créée.
 */
export async function readGroups(): Promise<
  {
    name: string;
    level: string | null;
    minAge: number | null;
    maxAge: number | null;
    maxSize: number | null;
    students: {
      firstName: string;
      level: string | null;
      paidMinutes: number | null;
      category: StudentCategory | null;
      birthDate: string | null;
      availability: [number, string, string][];
    }[];
  }[]
> {
  const { db, season } = await activeSeason();
  const [groupRows, levelRows, studentRows, memberRows, slotRows] = await Promise.all([
    db.select().from(groups).where(eq(groups.seasonId, season.id)),
    db.select().from(levels),
    db.select().from(students).where(eq(students.seasonId, season.id)),
    db.select().from(groupStudents),
    db.select().from(studentAvailabilities),
  ]);
  const levelOf = (id: string | null) => levelRows.find((l) => l.id === id)?.label ?? null;
  return groupRows
    .map((g) => ({
      name: g.name,
      level: levelOf(g.levelId),
      minAge: g.minAge,
      maxAge: g.maxAge,
      maxSize: g.maxSize,
      students: memberRows
        .filter((m) => m.groupId === g.id)
        .flatMap((m) => studentRows.filter((s) => s.id === m.studentId))
        .map((s) => ({
          firstName: s.firstName,
          level: levelOf(s.levelId),
          paidMinutes: s.paidMinutes,
          category: s.category,
          birthDate: s.birthDate,
          availability: slotRows
            .filter((a) => a.studentId === s.id)
            .map((a): [number, string, string] => [a.weekday, a.startTime, a.endTime]),
        }))
        .sort((a, b) => a.firstName.localeCompare(b.firstName)),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
