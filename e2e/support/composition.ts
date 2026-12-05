import { expect, type Locator, type Page } from "@playwright/test";
import type { SeedPlanning, SeedStudentDetails } from "../../src/test/e2e";
import { createSeason, fixToday, seedPlanning } from "./planning";
import { visit } from "./screens";

const kid: SeedStudentDetails = {
  category: "child",
  paidMinutes: 60,
  birthDate: "2018-03-01",
  level: "Mini tennis",
};
const adult: SeedStudentDetails = {
  category: "adult",
  paidMinutes: 90,
  birthDate: "1990-05-10",
  level: "Initiation",
};

/**
 * Club de la composition des groupes (lot L36) : 9 élèves sans groupe.
 * - Léa, Noé, Tom, Zoé : enfants de 8 ans en Mini tennis (6–9 ans), 1h,
 *   disponibles le mercredi 14h–16h → « Mini tennis · mercredi 14:00 », 4 / 4 ;
 * - Anne, Paul, Rémi : adultes en Initiation, 1h30, disponibles le mardi
 *   19h–21h, et Éric sans plage → « Initiation adultes · mardi 19:00 », 4 / 4
 *   (taille des groupes d'adultes réglée à 4) ;
 * - Inès, sans niveau : non placée, « Niveau non renseigné ».
 * Hugo, déjà dans « Galaxie », n'entre pas dans la composition. Julie est
 * disponible le mardi 18h–22h et le mercredi 13h–17h.
 */
export const compositionClub: SeedPlanning = {
  courts: [{ name: "Court 1", kind: "indoor" }],
  instructors: [
    {
      firstName: "Julie",
      lastName: "Test",
      initials: "JT",
      color: "#1D4ED8",
      availability: [
        [2, "18:00", "22:00"],
        [3, "13:00", "17:00"],
      ],
    },
  ],
  groups: [{ name: "Galaxie", level: "Mini tennis", students: ["Hugo"] }],
  studentsWithoutGroup: ["Léa", "Tom", "Zoé", "Noé", "Anne", "Paul", "Rémi", "Éric", "Inès"],
  lessons: [],
  levelRanges: { "Mini tennis": { minAge: 6, maxAge: 9 } },
  groupSizes: { adult: 4 },
  studentAvailability: {
    Hugo: [[3, "14:00", "16:00"]],
    Léa: [[3, "14:00", "16:00"]],
    Tom: [[3, "14:00", "16:00"]],
    Zoé: [[3, "14:00", "16:00"]],
    Noé: [[3, "14:00", "16:00"]],
    Anne: [[2, "19:00", "21:00"]],
    Paul: [[2, "19:00", "21:00"]],
    Rémi: [[2, "19:00", "21:00"]],
  },
  studentDetails: {
    Hugo: kid,
    Léa: kid,
    Tom: kid,
    Zoé: kid,
    Noé: kid,
    Anne: adult,
    Paul: adult,
    Rémi: adult,
    Éric: adult,
    Inès: { category: "child", paidMinutes: 60, birthDate: "2018-06-12" },
  },
};

export const MINI = "Mini tennis · mercredi 14:00";
export const ADULTS = "Initiation adultes · mardi 19:00";

/** Crée la saison, pose le club de la composition et ouvre l'onglet Groupes. */
export async function openCompositionClub(page: Page, spec: SeedPlanning = compositionClub) {
  await fixToday(page);
  await createSeason(page);
  await seedPlanning(page, spec);
  await visit(page, "/#/referentiels/groupes");
  await expect(page.getByRole("table", { name: "Groupes" })).toBeVisible();
}

/** Encart « N élèves sans groupe » de l'onglet Groupes. */
export function withoutGroupBanner(page: Page): Locator {
  return page.getByTestId("students-without-group");
}

export function composeDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: "Composer les groupes" });
}

/** Ouvre la fenêtre « Composer les groupes » depuis l'encart. */
export async function openComposeDialog(page: Page): Promise<Locator> {
  await withoutGroupBanner(page).getByRole("button", { name: "Composer les groupes" }).click();
  const dialog = composeDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

/**
 * « Déplacer vers… » : choisit la destination (`label` de la liste) de l'élève
 * `student` dans `scope` (carte ou section), puis l'applique par « Déplacer ».
 */
export async function moveStudent(scope: Locator, student: string, label: string) {
  const list = scope.getByLabel(`Déplacer ${student} vers…`, { exact: true });
  await list.selectOption({ label });
  await expect(list).not.toHaveValue("");
  await scope.getByRole("button", { name: `Déplacer ${student}`, exact: true }).click();
}

/** Carte d'un groupe proposé, par son nom (tel qu'il est saisi). */
export function proposedGroup(dialog: Locator, name: string): Locator {
  return dialog.getByRole("group", { name, exact: true });
}
