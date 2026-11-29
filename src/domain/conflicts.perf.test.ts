/**
 * Mesure du calcul des conflits d'une semaine (docs/SPECS.md §7 et §11.5),
 * lancée par `pnpm test:perf` (`PERF`) : hors de `pnpm test`, où la charge de
 * la machine la rendait instable.
 */
import { describe, expect, it } from "vitest";
import { perfLimit } from "@/test/perf";
import { lesson, SEASON } from "@/test/planning";
import { medianDuration } from "@/test/volumetry";
import { createConflictIndex, detectConflicts, slotsFromOccurrences } from "./conflicts";
import { weekOccurrences } from "./occurrences";

// Volumétrie cible (§11.5) : 10 courts, 20 moniteurs, 60 groupes, 500 élèves, 150 cours.
const courts = Array.from({ length: 10 }, (_, i) => ({ id: `c${i}`, name: `Court ${i + 1}` }));
const instructors = Array.from({ length: 20 }, (_, i) => ({
  id: `m${i}`,
  firstName: `Moniteur ${i}`,
  availabilities: [1, 2, 3, 4, 5, 6].map((weekday) => ({
    weekday,
    startTime: "09:00",
    endTime: i % 2 === 0 ? "21:00" : "18:00",
  })),
  unavailabilities: [{ startsAt: "2026-11-11T08:00", endsAt: "2026-11-11T12:00" }],
}));
const groups = Array.from({ length: 60 }, (_, i) => ({
  id: `g${i}`,
  name: `Groupe ${i}`,
  maxSize: 8,
  minAge: 6 + (i % 10),
  maxAge: 8 + (i % 10),
}));
const students = Array.from({ length: 500 }, (_, i) => ({
  id: `e${i}`,
  firstName: `Prénom ${i}`,
  lastName: `Nom ${i}`,
  birthDate: `${2008 + (i % 15)}-0${1 + (i % 9)}-15`,
  // Un élève sur deux a des plages (le samedi matin) : le 7e contrôle travaille.
  availabilities: i % 2 === 0 ? [{ weekday: 6, startTime: "09:00", endTime: "12:00" }] : [],
}));
const memberships = students.flatMap((s, i) => [
  { groupId: `g${i % 60}`, studentId: s.id },
  ...(i % 3 === 0 ? [{ groupId: `g${(i * 7) % 60}`, studentId: s.id }] : []),
]);
const lessons = Array.from({ length: 150 }, (_, i) =>
  lesson({
    id: `l${i}`,
    weekday: 1 + (i % 6),
    startTime: `${String(9 + (i % 12)).padStart(2, "0")}:${i % 4 === 0 ? "30" : "00"}`,
    durationMinutes: 60 + 15 * (i % 3),
    courtId: `c${i % 10}`,
    groupId: `g${i % 60}`,
    instructorId: `m${i % 20}`,
  }),
);
const source = { lessons, exceptions: [], closures: [], season: SEASON };
const references = {
  courts,
  instructors,
  groups,
  students,
  memberships,
  referenceDate: SEASON.startDate,
};

const week = (lessonCourtsMax: number | null) => () =>
  detectConflicts(
    slotsFromOccurrences(weekOccurrences(source, "2026-11-09")),
    createConflictIndex({ ...references, lessonCourtsMax }),
  );

describe("performance", () => {
  it("calcule les conflits d'une semaine de 150 cours en moins de 10 ms", async () => {
    const run = week(null);
    expect(run().size).toBeGreaterThan(0);
    expect(await medianDuration(run, { runs: 21, warmup: 5, label: "conflits" })).toBeLessThan(
      perfLimit(10),
    );
  });

  it("garde ce temps avec la limite de courts (contrôle 8)", async () => {
    const run = week(2);
    // La limite travaille : des cours en sont avertis.
    const limited = [...run().values()].flat().filter((c) => c.kind === "courts_limit");
    expect(limited.length).toBeGreaterThan(0);
    expect(
      await medianDuration(run, { runs: 21, warmup: 5, label: "conflits avec limite de courts" }),
    ).toBeLessThan(perfLimit(10));
  });
});
