import { describe, expect, it } from "vitest";
import {
  countByLevel,
  currentLevelFilter,
  describeGroupCount,
  describeLevelCounts,
  groupsWithLessons,
  levelFilterOptions,
  matchesLevel,
  NO_LEVEL,
} from "./restitution";

const levels = [
  { id: "mini", sortOrder: 1 },
  { id: "init", sortOrder: 2 },
  { id: "baby", sortOrder: 0 },
];
const mini = { levelId: "mini", levelLabel: "Mini tennis" };
const init = { levelId: "init", levelLabel: "Initiation" };
const none = { levelId: null, levelLabel: null };

describe("restitution de la liste des groupes", () => {
  it("compte les groupes : total, puis « N sur M » une fois filtrée", () => {
    expect(describeGroupCount(5, 5)).toBe("5 groupes");
    expect(describeGroupCount(1, 1)).toBe("1 groupe");
    expect(describeGroupCount(0, 0)).toBe("0 groupe");
    expect(describeGroupCount(3, 5)).toBe("3 sur 5");
  });

  it("décompte les groupes par niveau, dans l'ordre du référentiel, « Sans niveau » en dernier", () => {
    const counts = countByLevel([none, init, mini, mini, init, mini], levels);
    expect(counts).toEqual([
      { key: "mini", label: "Mini tennis", count: 3 },
      { key: "init", label: "Initiation", count: 2 },
      { key: NO_LEVEL, label: "Sans niveau", count: 1 },
    ]);
    expect(describeLevelCounts(counts)).toBe("Mini tennis 3 · Initiation 2 · Sans niveau 1");
    // Niveau sans groupe (« baby ») absent ; aucun groupe : aucun décompte.
    expect(countByLevel([], levels)).toEqual([]);
  });

  it("filtre sur un niveau, sur les groupes sans niveau, ou laisse tout passer", () => {
    expect([mini, init, none].filter((g) => matchesLevel(g, ""))).toHaveLength(3);
    expect([mini, init, none, mini].filter((g) => matchesLevel(g, "mini"))).toEqual([mini, mini]);
    expect([mini, init, none].filter((g) => matchesLevel(g, NO_LEVEL))).toEqual([none]);
  });

  it("propose les niveaux actifs, les archivés encore utilisés, et « Sans niveau » s'il sert", () => {
    const referential = [
      { id: "baby", label: "Baby tennis", active: true },
      { id: "galaxie", label: "Galaxie blanc", active: false },
      { id: "mini", label: "Mini tennis", active: true },
      { id: "ancien", label: "Ancien", active: false },
    ];
    const galaxie = { levelId: "galaxie", levelLabel: "Galaxie blanc" };
    const options = levelFilterOptions(referential, countByLevel([mini, galaxie, none], levels));
    expect(options).toEqual([
      { value: "", label: "Tous les niveaux" },
      { value: "baby", label: "Baby tennis" },
      { value: "galaxie", label: "Galaxie blanc" },
      { value: "mini", label: "Mini tennis" },
      { value: NO_LEVEL, label: "Sans niveau" },
    ]);
    // Sans groupe sans niveau ni groupe d'un niveau archivé : niveaux actifs seuls.
    expect(levelFilterOptions(referential, countByLevel([mini], levels))).toEqual([
      { value: "", label: "Tous les niveaux" },
      { value: "baby", label: "Baby tennis" },
      { value: "mini", label: "Mini tennis" },
    ]);
  });

  it("revient à tous les niveaux quand le choix n'est plus proposé", () => {
    const options = levelFilterOptions(
      [{ id: "mini", label: "Mini tennis", active: true }],
      countByLevel([mini], levels),
    );
    expect(currentLevelFilter("mini", options)).toBe("mini");
    expect(currentLevelFilter("", options)).toBe("");
    expect(currentLevelFilter(NO_LEVEL, options)).toBe("");
    expect(currentLevelFilter("galaxie", options)).toBe("");
  });

  it("repère les groupes qui ont un cours au planning habituel, à la date de référence", () => {
    const season = { startDate: "2026-09-01", endDate: "2027-06-30" };
    const lessons = [
      { groupId: "a", effectiveFrom: "2026-09-01", effectiveTo: null },
      // Cours terminé avant la date de référence : le groupe n'a plus de cours.
      { groupId: "b", effectiveFrom: "2026-09-01", effectiveTo: "2026-10-31" },
      // Cours qui ne commence qu'après.
      { groupId: "c", effectiveFrom: "2027-01-04", effectiveTo: null },
    ];
    expect(groupsWithLessons(lessons, season, "2026-11-04")).toEqual(new Set(["a"]));
    // Avant la saison, la date de référence est son premier jour.
    expect(groupsWithLessons(lessons, season, "2026-07-14")).toEqual(new Set(["a", "b"]));
    expect(groupsWithLessons([], season, "2026-11-04")).toEqual(new Set());
  });
});
