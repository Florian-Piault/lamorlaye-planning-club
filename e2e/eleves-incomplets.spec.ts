import { expect, type Page, test } from "@playwright/test";
import { createSeason, demoClub, fixToday, seedPlanning } from "./support/planning";

/**
 * Élèves incomplets dans la liste (lot L37, `.plan/eleves-incomplets/spec.md`) :
 * une ligne à qui manque la date de naissance, la durée payée, le niveau ou les
 * disponibilités est teintée, précédée d'une icône, et sa bulle d'aide dit ce
 * qui manque ; le même texte suit le nom pour le lecteur d'écran.
 */

test.beforeEach(async ({ page }) => {
  await fixToday(page);
});

const row = (page: Page, firstName: string) =>
  page.getByRole("table", { name: "Élèves" }).getByRole("row", { name: new RegExp(firstName) });

test("signale les élèves incomplets, avec ce qui leur manque", async ({ page }) => {
  await createSeason(page);
  await seedPlanning(page, {
    ...demoClub,
    groups: [],
    lessons: [],
    studentsWithoutGroup: ["Léa", "Tom"],
    studentDetails: {
      Léa: { birthDate: "2016-04-10", paidMinutes: 60, level: "Mini tennis" },
      Tom: { birthDate: "2015-02-01" },
    },
    studentAvailability: { Léa: [[3, "14:00", "17:00"]] },
  });
  await page.goto("/#/referentiels/eleves");

  // Léa : fiche complète, ligne normale.
  const lea = row(page, "Léa");
  await expect(lea).toBeVisible();
  await expect(lea).not.toHaveAttribute("data-incomplete");

  // Tom : durée, niveau et disponibilités manquent.
  const tom = row(page, "Tom");
  await expect(tom).toHaveAttribute("data-incomplete", "");
  const text = "À compléter : durée payée, niveau, disponibilités";
  await expect(
    tom.getByRole("button", { name: "Test Tom", exact: true }),
  ).toHaveAccessibleDescription(text);
  await tom.getByRole("cell").nth(2).hover();
  await expect(page.getByRole("tooltip")).toHaveText(text);
});
