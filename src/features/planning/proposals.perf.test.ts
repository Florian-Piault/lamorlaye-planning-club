/**
 * Mesure du calcul des propositions de créneaux pour un groupe (docs/SPECS.md
 * §7 bis, lot L28 : « sous la seconde sur `seedVolume` »), lancée par
 * `pnpm test:perf` (`PERF`).
 */
import { describe, expect, it } from "vitest";
import { perfLimit } from "@/test/perf";
import {
  buildVolumeData,
  medianDuration,
  TARGET_VOLUME,
  VOLUME_SEASON,
  VOLUME_STUDENT_SLOTS,
} from "@/test/volumetry";
import { type ProposalSource, proposalsFor, proposalsForGroups } from "./proposals";

// Club à la volumétrie cible (§11.5), avec les plages d'élèves de `seedVolume({ studentAvailability: true })`.
const data = buildVolumeData("saison");
const studentSlots = (rank: number) =>
  (
    VOLUME_STUDENT_SLOTS[Math.floor(rank / TARGET_VOLUME.groups) % VOLUME_STUDENT_SLOTS.length] ??
    []
  ).map(([weekday, startTime, endTime]) => ({ weekday, startTime, endTime }));

const source = (lessonCourtsMax: number | null): ProposalSource => ({
  refs: {
    courts: data.courts,
    instructors: data.instructors.map((instructor) => ({
      ...instructor,
      availabilities: data.availabilities.filter((a) => a.instructorId === instructor.id),
    })),
    students: data.students.map((s, rank) => ({
      ...s,
      category: null,
      paidMinutes: rank % 3 === 0 ? 90 : 60,
      availabilities: studentSlots(rank),
    })),
    memberships: data.memberships,
  } as unknown as ProposalSource["refs"],
  lessons: data.lessons,
  season: {
    startDate: VOLUME_SEASON.startDate,
    displayStartTime: "08:00",
    displayEndTime: "22:00",
    displayedDays: [1, 2, 3, 4, 5, 6, 7],
    lessonCourtsMax,
  },
});

describe("performance", () => {
  it.each([
    ["sans limite de courts", null],
    ["avec une limite de 8 courts", 8],
  ])("propose des créneaux pour un groupe en moins d'une seconde (%s)", async (_, limit) => {
    const club = source(limit);
    const groupId = data.groups[0]?.id ?? "";
    const run = () => proposalsFor(club, groupId, 60);
    // Le calcul travaille : des propositions, avec des élèves indisponibles.
    const { proposals } = run();
    expect(proposals).toHaveLength(10);
    expect(proposals.some((p) => p.unavailable.length > 0)).toBe(true);
    expect(
      await medianDuration(run, {
        runs: 11,
        warmup: 2,
        label: `propositions ${limit ?? "sans limite"}`,
      }),
    ).toBeLessThan(perfLimit(1000));
  });
});

describe("performance du mode global", () => {
  it("propose pour 60 groupes sans cours en moins de 200 ms", async () => {
    // Aucun cours placé : les 60 groupes de la volumétrie cible sont sans cours.
    const club: ProposalSource = { ...source(8), lessons: [] };
    const groups = data.groups.map((g) => ({ id: g.id, name: g.name, active: true }));
    expect(groups).toHaveLength(TARGET_VOLUME.groups);
    const run = () => proposalsForGroups(club, groups);
    // Le calcul travaille : la plupart des groupes reçoivent une proposition.
    expect(run().placed.length).toBeGreaterThan(TARGET_VOLUME.groups / 2);
    expect(
      await medianDuration(run, { runs: 5, warmup: 1, label: "mode global, 60 groupes" }),
    ).toBeLessThan(perfLimit(200));
  });
});
