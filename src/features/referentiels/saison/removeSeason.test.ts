import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { AppDatabase } from "@/db";
import { duplicateSeason, getSeason } from "@/db/repositories/seasons";
import { openTestDatabase } from "@/test/database";
import { seedSeason } from "@/test/fixtures";
import { removeSeason } from "./removeSeason";

let database: AppDatabase;

beforeEach(async () => {
  database = await openTestDatabase();
});

afterEach(async () => {
  await database.driver.close();
});

/** 2026-2027 terminée, 2027-2028 en cours. */
async function twoSeasons() {
  const archived = await seedSeason(database.db);
  const { season: active } = await duplicateSeason(database.db, archived.id, {
    name: "2027-2028",
    startDate: "2027-09-01",
    endDate: "2028-06-30",
    displayStartTime: "08:00",
    displayEndTime: "22:00",
    displayedDays: [1, 2, 3, 4, 5, 6, 7],
    lessonCourtsMax: null,
    childGroupSize: 4,
    adultGroupSize: 6,
  });
  return { archived: { ...archived, status: "archived" as const }, active };
}

describe("suppression d'une saison depuis sa fiche : pile d'annulation des imports", () => {
  it("vide la pile des imports quand la saison en cours est supprimée", async () => {
    const { archived, active } = await twoSeasons();
    let resets = 0;
    const reactivated = await removeSeason(database.db, active, { reset: () => resets++ });
    expect(reactivated?.id).toBe(archived.id);
    expect(await getSeason(database.db, active.id)).toBeUndefined();
    expect(resets).toBe(1);
  });

  it("garde la pile des imports quand une saison terminée est supprimée", async () => {
    const { archived, active } = await twoSeasons();
    let resets = 0;
    expect(await removeSeason(database.db, archived, { reset: () => resets++ })).toBeNull();
    expect(await getSeason(database.db, archived.id)).toBeUndefined();
    expect((await getSeason(database.db, active.id))?.status).toBe("active");
    expect(resets).toBe(0);
  });

  it("ne vide rien si la suppression échoue", async () => {
    let resets = 0;
    await expect(
      removeSeason(database.db, { id: "inconnue", status: "active" }, { reset: () => resets++ }),
    ).rejects.toThrow(/introuvable/);
    expect(resets).toBe(0);
  });
});
