import { expect, test } from "@playwright/test";
import type { SeedInstructor, SeedPlanning, SeedStudentDetails } from "../src/test/e2e";
import {
  composeDialog,
  moveStudent,
  openComposeDialog,
  proposedGroup,
  withoutGroupBanner,
} from "./support/composition";
import {
  createSeason,
  fixToday,
  readGroups,
  readLessons,
  type StoredGroup,
  type StoredLesson,
  seedPlanning,
} from "./support/planning";
import { visit } from "./support/screens";

/**
 * Parcours complet du chantier « composition des groupes » (lot L30) : 40
 * élèves sans groupe → « Composer les groupes » → retouches → « Créer N
 * groupes » → « Placer les cours » → tout accepter. Les groupes créés et le
 * planning obtenu sont relus en base et confrontés aux règles : niveau, durée
 * payée, catégorie et tranche d'âge communs aux membres ; cours dans les
 * plages des élèves et du moniteur ; ni court ni moniteur pris deux fois ;
 * jamais plus de courts occupés en même temps que la limite de la saison.
 *
 * Club : 3 courts dont 2 réservés aux cours (réglés par la fiche de la
 * saison : le planning relit la saison de l'écran, pas la base), 3 moniteurs
 * (mardi, mercredi, jeudi, samedi), tous trois libres le mercredi après-midi.
 * Le mercredi à 14h, trois groupes veulent commencer : sans la limite, ils
 * prendraient les 3 courts. Élèves (catégorie, durée payée et date de
 * naissance renseignées) :
 * - Baby1–6 : Baby tennis (3–5 ans), 4 ans, 1h, mercredi 14h–16h ou samedi 9h–11h ;
 * - Mini1–11 : Mini tennis (6–9 ans), 8 ans, 1h, mercredi 14h–17h, samedi
 *   9h–12h, ou sans plage (Mini10, Mini11) ;
 * - Ini1–6 : Initiation (sans tranche), 12 ans, 1h30, mercredi 14h–15h30 (un seul
 *   créneau) ou samedi 10h–13h ;
 * - Adu1–8 : Initiation, adultes, 1h30, mardi 19h–21h30, jeudi 19h–22h, ou sans plage ;
 * - Perf1–5 : Perfectionnement, adultes, 1h, mardi 18h–20h ;
 * - non placés : Sansniveau (« Niveau non renseigné »), Horstranche (8 ans en
 *   Baby tennis), Seul (seul en Entraînement), Lundi (Mini tennis, le lundi
 *   seulement, sans moniteur).
 */
const SEASON_START = "2026-09-01";
const MINI_WEDNESDAY = "Mini tennis · mercredi 14:00";
const PERF = "Perfectionnement adultes · mardi 18:00";
const COURTS_MAX = 2;

const instructors: SeedInstructor[] = [
  {
    firstName: "Julie",
    lastName: "Test",
    initials: "JT",
    color: "#1D4ED8",
    availability: [
      [2, "17:00", "21:00"],
      [3, "13:00", "18:00"],
      [6, "09:00", "13:00"],
    ],
  },
  {
    firstName: "Karim",
    lastName: "Test",
    initials: "KT",
    color: "#C2410C",
    availability: [
      [3, "13:00", "18:00"],
      [6, "09:00", "13:00"],
    ],
  },
  {
    firstName: "Sophie",
    lastName: "Test",
    initials: "ST",
    color: "#15803D",
    availability: [
      [2, "18:00", "22:00"],
      [3, "13:00", "18:00"],
      [4, "18:00", "22:00"],
    ],
  },
];

type Kind = { names: string[]; details: SeedStudentDetails; slots: (i: number) => Slot[] };
type Slot = [number, string, string];

const baby: SeedStudentDetails = {
  category: "child",
  paidMinutes: 60,
  birthDate: "2022-03-15",
  level: "Baby tennis",
};
const mini: SeedStudentDetails = {
  category: "child",
  paidMinutes: 60,
  birthDate: "2018-05-01",
  level: "Mini tennis",
};
const kinds: Kind[] = [
  {
    names: ["Baby1", "Baby2", "Baby3", "Baby4", "Baby5", "Baby6"],
    details: baby,
    slots: (i) => (i < 4 ? [[3, "14:00", "16:00"]] : [[6, "09:00", "11:00"]]),
  },
  {
    names: Array.from({ length: 11 }, (_, i) => `Mini${i + 1}`),
    details: mini,
    slots: (i) => (i < 5 ? [[3, "14:00", "17:00"]] : i < 9 ? [[6, "09:00", "12:00"]] : []),
  },
  {
    names: Array.from({ length: 6 }, (_, i) => `Ini${i + 1}`),
    details: { category: "child", paidMinutes: 90, birthDate: "2014-02-10", level: "Initiation" },
    slots: (i) => (i < 3 ? [[3, "14:00", "15:30"]] : [[6, "10:00", "13:00"]]),
  },
  {
    names: Array.from({ length: 8 }, (_, i) => `Adu${i + 1}`),
    details: { category: "adult", paidMinutes: 90, birthDate: "1985-07-07", level: "Initiation" },
    slots: (i) => (i < 4 ? [[2, "19:00", "21:30"]] : i < 6 ? [[4, "19:00", "22:00"]] : []),
  },
  {
    names: Array.from({ length: 5 }, (_, i) => `Perf${i + 1}`),
    details: {
      category: "adult",
      paidMinutes: 60,
      birthDate: "1980-01-20",
      level: "Perfectionnement",
    },
    slots: () => [[2, "18:00", "20:00"]],
  },
  {
    names: ["Sansniveau"],
    details: { category: "child", paidMinutes: 60, birthDate: "2018-06-12" },
    slots: () => [[3, "14:00", "16:00"]],
  },
  {
    names: ["Horstranche"],
    details: { ...baby, birthDate: "2018-01-05" },
    slots: () => [[3, "14:00", "16:00"]],
  },
  {
    names: ["Seul"],
    details: { category: "adult", paidMinutes: 60, birthDate: "1990-04-04", level: "Entraînement" },
    slots: () => [[2, "18:00", "20:00"]],
  },
  {
    names: ["Lundi"],
    details: mini,
    slots: () => [[1, "10:00", "11:00"]],
  },
];

const club: SeedPlanning = {
  courts: [
    { name: "Court 1", kind: "indoor" },
    { name: "Court 2", kind: "indoor" },
    { name: "Court 3", kind: "outdoor" },
  ],
  instructors,
  groups: [],
  studentsWithoutGroup: kinds.flatMap((k) => k.names),
  lessons: [],
  levelRanges: {
    "Baby tennis": { minAge: 3, maxAge: 5 },
    "Mini tennis": { minAge: 6, maxAge: 9 },
  },
  studentAvailability: Object.fromEntries(
    kinds.flatMap((k) => k.names.map((name, i) => [name, k.slots(i)] as const)),
  ),
  studentDetails: Object.fromEntries(kinds.flatMap((k) => k.names.map((n) => [n, k.details]))),
};

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Âge au début de la saison (dates `AAAA-MM-JJ`). */
function ageAtStart(birthDate: string): number {
  const years = Number(SEASON_START.slice(0, 4)) - Number(birthDate.slice(0, 4));
  return SEASON_START.slice(5) < birthDate.slice(5) ? years - 1 : years;
}

/** Le créneau `[start, end[` du jour tient-il dans une des plages ? */
function covers(slots: readonly Slot[], weekday: number, start: number, end: number): boolean {
  return slots.some(
    ([day, from, to]) => day === weekday && minutes(from) <= start && end <= minutes(to),
  );
}

/** Règles d'un groupe créé par la composition ; renvoie les écarts. */
function groupFaults(group: StoredGroup): string[] {
  const [first] = group.students;
  if (!first) return [`${group.name} : aucun élève`];
  const faults: string[] = [];
  const range = club.levelRanges?.[group.level ?? ""];
  if (group.students.length < 2) faults.push(`${group.name} : moins de 2 élèves`);
  if (group.minAge !== (range?.minAge ?? null) || group.maxAge !== (range?.maxAge ?? null))
    faults.push(`${group.name} : tranche ${group.minAge}–${group.maxAge}`);
  const size = first.category === "child" ? 4 : 6;
  if (group.maxSize !== size) faults.push(`${group.name} : maximum ${group.maxSize}`);
  for (const s of group.students) {
    if (s.level !== group.level) faults.push(`${s.firstName} : niveau ${s.level}`);
    if (s.paidMinutes !== first.paidMinutes) faults.push(`${s.firstName} : durée ${s.paidMinutes}`);
    if (s.category !== first.category) faults.push(`${s.firstName} : catégorie ${s.category}`);
    const age = ageAtStart(s.birthDate ?? "");
    if (
      (group.minAge !== null && age < group.minAge) ||
      (group.maxAge !== null && age > group.maxAge)
    )
      faults.push(`${s.firstName} : ${age} ans`);
  }
  return faults;
}

/** Règles du planning obtenu ; renvoie les écarts. */
function planningFaults(groups: StoredGroup[], lessons: StoredLesson[]): string[] {
  const faults: string[] = [];
  const span = (l: StoredLesson) => {
    const start = minutes(l.startTime);
    return { start, end: start + l.durationMinutes };
  };
  for (const lesson of lessons) {
    const { start, end } = span(lesson);
    const group = groups.find((g) => g.name === lesson.group);
    if (!group) {
      faults.push(`${lesson.group} : groupe inconnu`);
      continue;
    }
    if (lesson.durationMinutes !== group.students[0]?.paidMinutes)
      faults.push(`${lesson.group} : cours de ${lesson.durationMinutes} min`);
    const instructor = instructors.find((i) => i.firstName === lesson.instructor);
    if (!covers(instructor?.availability ?? [], lesson.weekday, start, end))
      faults.push(`${lesson.group} : ${lesson.instructor} indisponible`);
    for (const s of group.students) {
      if (s.availability.length > 0 && !covers(s.availability, lesson.weekday, start, end))
        faults.push(`${lesson.group} : ${s.firstName} indisponible`);
    }
    const overlapping = lessons.filter((other) => {
      const o = span(other);
      return other !== lesson && other.weekday === lesson.weekday && o.start < end && start < o.end;
    });
    for (const other of overlapping) {
      if (other.court === lesson.court) faults.push(`${lesson.group} : ${lesson.court} pris`);
      if (other.instructor === lesson.instructor)
        faults.push(`${lesson.group} : ${lesson.instructor} déjà en cours`);
    }
    // Courts occupés à l'instant où ce cours commence.
    const atStart = lessons.filter((other) => {
      const o = span(other);
      return other.weekday === lesson.weekday && o.start <= start && start < o.end;
    });
    if (new Set(atStart.map((l) => l.court)).size > COURTS_MAX)
      faults.push(`${lesson.group} : plus de ${COURTS_MAX} courts occupés`);
  }
  return faults;
}

test.describe("de la composition au planning", () => {
  test("40 élèves sans groupe : composer, retoucher, créer, placer les cours et tout accepter", async ({
    page,
  }) => {
    await fixToday(page);
    await createSeason(page);
    // Limite réglée par la fiche de la saison, que le planning relit ensuite.
    const season = page.getByRole("form", { name: "Saison" });
    const reserved = season.getByLabel("Courts réservés aux cours", { exact: true });
    await reserved.fill(String(COURTS_MAX));
    await season.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByTestId("toast")).toHaveText("Modifications enregistrées.");
    await expect(reserved).toHaveValue(String(COURTS_MAX));
    await seedPlanning(page, club);
    await visit(page, "/#/referentiels/groupes");
    await expect(withoutGroupBanner(page)).toContainText("40 élèves sans groupe");

    const dialog = await openComposeDialog(page);
    await expect(dialog).toHaveAccessibleDescription(
      "10 groupes proposés pour 36 élèves sans groupe · 4 non placés",
    );
    await expect(
      dialog.getByRole("list", { name: "Élèves non placés" }).getByRole("listitem"),
    ).toHaveText([
      /^Horstranche Test8 ans.*Âge hors de la tranche du niveau/,
      /^Lundi Test8 ans.*Aucun créneau possible/,
      /^Sansniveau Test8 ans.*Niveau non renseigné/,
      /^Seul Test36 ans.*Aucun autre élève compatible/,
    ]);

    // Retouches : Mini5 rejoint l'autre groupe du mercredi 14h (même créneau),
    // le groupe restant (Mini10 et Mini11, sans plage) est renommé, et Perf5
    // est retiré à la main.
    const miniBis = proposedGroup(dialog, `${MINI_WEDNESDAY} (2)`);
    const mini = proposedGroup(dialog, MINI_WEDNESDAY);
    await moveStudent(miniBis, "Mini5 Test", `${MINI_WEDNESDAY} (4 / 4)`);
    await expect(mini.getByTestId("group-size")).toHaveText("5 / 4 · trop plein");
    await expect(miniBis.getByTestId("group-size")).toHaveText("Incomplet : 2 / 4");
    await expect(
      mini.getByRole("list", { name: `Élèves de ${MINI_WEDNESDAY}` }).getByRole("listitem"),
    ).toContainText([/^Mini5 Test/]);
    await miniBis.getByLabel("Nom du groupe", { exact: true }).fill("Mini sans horaires");
    const renamed = proposedGroup(dialog, "Mini sans horaires");
    await expect(renamed.getByLabel("Nom du groupe", { exact: true })).toHaveValue(
      "Mini sans horaires",
    );
    await expect(renamed.getByTestId("group-size")).toHaveText("Incomplet : 2 / 4");
    await moveStudent(proposedGroup(dialog, PERF), "Perf5 Test", "Non placé");
    await expect(proposedGroup(dialog, PERF).getByTestId("group-size")).toHaveText(
      "Incomplet : 4 / 6",
    );
    await expect(dialog).toHaveAccessibleDescription(
      "10 groupes proposés pour 35 élèves sans groupe · 5 non placés",
    );

    await dialog.getByRole("button", { name: "Créer 10 groupes" }).click();
    await expect(composeDialog(page)).toBeHidden();
    const toast = page.getByTestId("toast");
    await expect(toast).toContainText("10 groupes créés");
    // Perf5 et les quatre non placés restent sans groupe.
    await expect(withoutGroupBanner(page)).toContainText("5 élèves sans groupe");

    // « Placer les cours » tout de suite (le toast se ferme après quelques secondes),
    // la base est relue ensuite.
    await toast.getByRole("button", { name: "Placer les cours" }).click();
    const proposals = page.getByRole("dialog", { name: "Proposer pour les groupes sans cours" });
    await expect(proposals).toBeVisible();

    const groups = await readGroups(page);
    expect(groups.map((g) => [g.name, g.students.length])).toEqual([
      ["Baby tennis · mercredi 14:00", 4],
      ["Baby tennis · samedi 09:00", 2],
      ["Initiation · mercredi 14:00", 3],
      ["Initiation · samedi 10:00", 3],
      ["Initiation adultes · jeudi 19:00", 4],
      ["Initiation adultes · mardi 19:00", 4],
      ["Mini sans horaires", 2],
      [MINI_WEDNESDAY, 5],
      ["Mini tennis · samedi 09:00", 4],
      [PERF, 4],
    ]);
    expect(groups.flatMap(groupFaults)).toEqual([]);

    // Une proposition par groupe, toutes acceptées une à une.
    const rows = proposals.getByTestId("group-proposal");
    await expect(rows).toHaveCount(10);
    await expect(proposals.getByRole("list", { name: "Non placés" })).toHaveCount(0);
    for (const group of groups) {
      const row = rows.filter({
        has: page.getByRole("cell", { name: group.name, exact: true }),
      });
      await proposals.getByRole("button", { name: `Accepter : ${group.name}` }).click();
      await expect(row).toHaveAttribute("data-status", "accepted");
      await expect(row).toContainText("Cours créé");
    }

    const lessons = await readLessons(page);
    expect(lessons.map((l) => l.group).sort()).toEqual(groups.map((g) => g.name).sort());
    expect(planningFaults(groups, lessons)).toEqual([]);
    // Le mercredi, l'Initiation (14h–15h30 seulement) et les Baby tennis occupent
    // les 2 courts réservés à 14h : avec un troisième court et un moniteur libres,
    // les Mini tennis attendent 15h, la fin du cours des Baby tennis.
    expect(
      lessons
        .filter((l) => l.weekday === 3)
        .map((l) => [l.group, l.startTime, l.durationMinutes])
        .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    ).toEqual([
      ["Baby tennis · mercredi 14:00", "14:00", 60],
      ["Initiation · mercredi 14:00", "14:00", 90],
      [MINI_WEDNESDAY, "15:00", 60],
    ]);
  });
});
