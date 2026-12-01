import { expect, type Page, test } from "@playwright/test";
import {
  createSeason,
  demoClub,
  fixToday,
  hoverLesson,
  lesson,
  openPlanning,
  seedPlanning,
} from "./support/planning";
import { visit } from "./support/screens";

/**
 * Niveaux du club et effectif facultatif (lot L24, docs/SPECS.md §3.4, §3.5 bis,
 * §8) : une base neuve propose les 5 niveaux du club ; un groupe peut n'avoir
 * aucun effectif maximum, et affiche alors « N élèves » sans jamais être
 * signalé trop plein.
 */
const CLUB_LEVELS = [
  "Baby tennis",
  "Mini tennis",
  "Initiation",
  "Perfectionnement",
  "Entraînement",
];

/** Dix élèves « Test » dans « Réserve », limité à 9 : lui est trop plein. */
const STUDENTS = ["Ana", "Ben", "Cléa", "Dan", "Eva", "Fred", "Gina", "Hugo", "Inès", "Jules"];

function groupForm(page: Page) {
  return page.getByRole("dialog", { name: "Nouveau groupe" });
}

test.describe("niveaux du club et effectif facultatif", () => {
  test("sur une base neuve, le choix du niveau propose exactement les 5 niveaux du club", async ({
    page,
  }) => {
    await createSeason(page);
    await visit(page, "/#/referentiels/niveaux");
    await expect(
      page.getByRole("list", { name: "Niveaux" }).getByTestId("sortable-item"),
    ).toHaveText(CLUB_LEVELS.map((label) => new RegExp(label)));

    await visit(page, "/#/referentiels/groupes");
    await page.getByRole("button", { name: "Nouveau groupe" }).click();
    await expect(
      groupForm(page).getByLabel("Niveau", { exact: true }).locator("option"),
    ).toHaveText(["— Aucun —", ...CLUB_LEVELS]);
  });

  test("un groupe créé sans maximum compte 10 élèves sans être signalé trop plein", async ({
    page,
  }) => {
    await fixToday(page);
    await createSeason(page);
    await seedPlanning(page, {
      courts: [],
      instructors: [],
      groups: [{ name: "Réserve", maxSize: 9, students: STUDENTS }],
      lessons: [],
    });
    await visit(page, "/#/referentiels/groupes");

    // Le champ est vide par défaut et peut le rester.
    await page.getByRole("button", { name: "Nouveau groupe" }).click();
    const form = groupForm(page);
    await form.getByLabel("Nom", { exact: true }).fill("Loisirs");
    const level = form.getByLabel("Niveau", { exact: true });
    await level.selectOption({ label: "Initiation" });
    await expect(level.locator("option:checked")).toHaveText("Initiation");
    await expect(form.getByLabel("Élèves au maximum", { exact: true })).toHaveValue("");
    await form.getByRole("button", { name: "Créer le groupe" }).click();
    await expect(form).toBeHidden();
    await expect(page.getByTestId("toast")).toContainText("Groupe « Loisirs » créé");

    await page.getByRole("link", { name: "Loisirs", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Loisirs", exact: true })).toBeVisible();
    await expect(page.getByTestId("group-size")).toHaveText("0 élève");

    const search = page.getByLabel("Ajouter un élève (nom, prénom, téléphone)", { exact: true });
    const members = page.getByRole("table", { name: "Élèves du groupe" });
    for (const [index, firstName] of STUDENTS.entries()) {
      await search.fill(firstName.toLowerCase());
      await page.getByRole("option", { name: new RegExp(`^Test ${firstName}`) }).click();
      // En-tête compris.
      await expect(members.getByRole("row")).toHaveCount(index + 2);
    }
    await expect(page.getByTestId("group-size")).toHaveText("10 élèves");
    await expect(page.getByTestId("group-size")).not.toHaveClass(/destructive/);
    await expect(page.getByRole("list", { name: "Alertes" })).toBeEmpty();

    await visit(page, "/#/referentiels/groupes");
    const table = page.getByRole("table", { name: "Groupes" });
    const loisirs = table.getByRole("row", { name: /Loisirs/ });
    await expect(loisirs).toContainText("10 élèves");
    await expect(loisirs.getByLabel("Groupe trop plein", { exact: true })).toHaveCount(0);
    // Avec un maximum, le dépassement reste signalé.
    const reserve = table.getByRole("row", { name: /Réserve/ });
    await expect(reserve).toContainText("10 / 9");
    await expect(reserve.getByLabel("Groupe trop plein", { exact: true })).toBeVisible();
  });

  test("la grille, la fiche au survol et le panneau du cours affichent « N élèves » sans maximum", async ({
    page,
  }) => {
    await fixToday(page);
    await openPlanning(page, {
      ...demoClub,
      groups: [{ name: "Loisirs", students: ["Ana", "Ben", "Cléa"] }],
      lessons: [
        {
          weekday: 1,
          startTime: "17:00",
          durationMinutes: 60,
          court: "Court 1",
          group: "Loisirs",
          instructor: "Julie",
        },
      ],
    });
    const loisirs = lesson(page, "Loisirs");
    await expect(loisirs).toContainText("JM · 3 élèves");

    const card = await hoverLesson(page, loisirs);
    await expect(card).toContainText("3 élèves");
    await expect(card).not.toContainText("élèves élèves");

    await loisirs.click();
    const panel = page.getByRole("form", { name: "Modifier le cours" });
    await expect(panel).toBeVisible();
    await expect(panel.getByLabel("Groupe", { exact: true }).locator("option:checked")).toHaveText(
      "Loisirs (3 élèves)",
    );
  });
});
