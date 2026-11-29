import { expect, type Page, test } from "@playwright/test";
import type { SeedPlanning } from "../src/test/e2e";
import { createSeason, fixToday, seedPlanning } from "./support/planning";
import { visit } from "./support/screens";

/**
 * Contrôles de durée et répartition des groupes (lot L25, docs/SPECS.md §8) :
 * parmi les élèves à ajouter, celui dont la durée payée diffère de la durée
 * des cours du groupe porte le badge « durée différente », avec en bulle la
 * durée du cours ; l'ajout reste possible et le membre est signalé dans la
 * zone de messages de « Élèves du groupe ». Une ligne sous le titre donne la
 * répartition filles/garçons et enfants/adultes (valeurs renseignées seules).
 *
 * « Une heure » a un cours d'1h le mercredi à 14h00 ; « Sans cours » n'en a
 * pas. Tous les élèves s'appellent « Test » : la recherche « test » les
 * propose tous, par ordre alphabétique. Sexe, catégorie et durée payée sont
 * posés par `seedPlanning({ studentDetails })`.
 */
const club: SeedPlanning = {
  courts: [{ name: "Court 1", kind: "indoor" }],
  instructors: [
    {
      firstName: "Julie",
      lastName: "Martin",
      initials: "JM",
      color: "#1D4ED8",
      availability: [[3, "13:00", "19:00"]],
    },
  ],
  groups: [
    { name: "Une heure", maxSize: 8, students: ["Aaron", "Béa"] },
    { name: "Réserve", students: ["Alice", "Bruno", "Chloé"] },
    { name: "Sans cours", students: [] },
  ],
  lessons: [
    {
      weekday: 3,
      startTime: "14:00",
      durationMinutes: 60,
      court: "Court 1",
      group: "Une heure",
      instructor: "Julie",
    },
  ],
  studentDetails: {
    Aaron: { sex: "M", category: "child", paidMinutes: 60 },
    Béa: { sex: "F", category: "child" },
    // Alice a payé 1h30 : hors durée dans « Une heure ».
    Alice: { sex: "F", category: "adult", paidMinutes: 90 },
    Bruno: { paidMinutes: 60 },
    // Chloé n'a aucune durée payée : jamais signalée.
  },
};

async function openGroup(page: Page, name: string) {
  await fixToday(page);
  await createSeason(page);
  await seedPlanning(page, club);
  await visit(page, "/#/referentiels/groupes");
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
}

function search(page: Page) {
  return page.getByLabel("Ajouter un élève (nom, prénom, téléphone)", { exact: true });
}

test.describe("composition d'un groupe selon la durée payée, et répartition", () => {
  test("sur un groupe au cours d'1h, le candidat payé 1h30 porte le badge ; une fois ajouté, il est signalé dans « Élèves du groupe »", async ({
    page,
  }) => {
    await openGroup(page, "Une heure");
    const alerts = page.getByRole("list", { name: "Alertes" });
    const breakdown = page.getByTestId("group-breakdown");
    const members = page.getByRole("table", { name: "Élèves du groupe" });
    await expect(alerts).toBeEmpty();
    // Aaron (1h, comme le cours) et Béa (sans durée) ne sont pas signalés.
    await expect(breakdown).toHaveText("1 fille, 1 garçon · 2 enfants");

    await search(page).fill("test");
    const options = page.getByRole("listbox", { name: "Élèves trouvés" }).getByRole("option");
    await expect(options).toHaveText([/^Test Alice/, /^Test Bruno/, /^Test Chloé/]);
    const badges = page.getByTestId("duration-badge");
    await expect(badges).toHaveCount(1);
    await expect(options.nth(0).getByTestId("duration-badge")).toHaveText("durée différente");
    await expect(options.nth(0)).toHaveAccessibleName(
      "Test Alice, durée différente : 1h30 payée, cours de 1h",
    );
    // Bruno (1h) et Chloé (sans durée payée) : rien.
    await expect(options.nth(1)).toHaveAccessibleName("Test Bruno");
    await expect(options.nth(2)).toHaveAccessibleName("Test Chloé");

    await badges.hover();
    await expect(page.getByRole("tooltip")).toHaveText(
      "Durée différente : 1h30 payée, cours de 1h",
    );
    await page.mouse.move(5, 5);
    await expect(page.getByRole("tooltip")).toBeHidden();

    // Au clavier, sans survol : les deux durées se lisent sous le nom de l'option active.
    await search(page).press("ArrowDown");
    await expect(options.nth(0)).toHaveAttribute("aria-selected", "true");
    await expect(options.nth(0).getByTestId("duration-summary")).toBeVisible();
    await expect(options.nth(0).getByTestId("duration-summary")).toHaveText(
      "Durée payée : 1h30, cours de 1h",
    );
    await expect(page.getByTestId("duration-summary")).toHaveCount(1);

    // L'ajout reste possible ; rien ne bouge sous le curseur.
    const importButton = page.getByRole("link", { name: "Importer ou coller une liste" });
    const removeAaron = page.getByRole("button", { name: "Retirer Test Aaron du groupe" });
    const before = [await importButton.boundingBox(), await removeAaron.boundingBox()];
    await options.nth(0).click();
    await expect(members.getByRole("row", { name: /Test Alice/ })).toBeVisible();
    await expect(page.getByTestId("group-size")).toHaveText("3 / 8");
    await expect(alerts).toHaveText(
      "1 élève à durée différente des cours (1h) : Alice Test (1h30)",
    );
    await expect(breakdown).toHaveText("2 filles, 1 garçon · 2 enfants, 1 adulte");
    const after = [await importButton.boundingBox(), await removeAaron.boundingBox()];
    expect(before.every((box) => box !== null)).toBe(true);
    expect(after.map((box) => box?.y)).toEqual(before.map((box) => box?.y));

    // Retirée, l'alerte disparaît.
    await page.getByRole("button", { name: "Retirer Test Alice du groupe" }).click();
    await expect(members.getByRole("row", { name: /Test Alice/ })).toHaveCount(0);
    await expect(alerts).toBeEmpty();
    await expect(breakdown).toHaveText("1 fille, 1 garçon · 2 enfants");
  });

  test("sur un groupe sans cours, aucun candidat ne porte le badge ; la répartition reste vide sans valeur renseignée", async ({
    page,
  }) => {
    await openGroup(page, "Sans cours");
    const breakdown = page.getByTestId("group-breakdown");
    const alerts = page.getByRole("list", { name: "Alertes" });
    await expect(page.getByTestId("group-size")).toHaveText("0 élève");
    await expect(breakdown).toHaveText("");

    await search(page).fill("test");
    const options = page.getByRole("listbox", { name: "Élèves trouvés" }).getByRole("option");
    await expect(options).toHaveText([
      /^Test Aaron/,
      /^Test Alice/,
      /^Test Béa/,
      /^Test Bruno/,
      /^Test Chloé/,
    ]);
    await expect(page.getByTestId("duration-badge")).toHaveCount(0);
    await expect(options.nth(1)).toHaveAccessibleName("Test Alice");

    // Chloé n'a ni sexe ni catégorie : la ligne reste vide, sans alerte.
    await options.nth(4).click();
    await expect(page.getByTestId("group-size")).toHaveText("1 élève");
    await expect(breakdown).toHaveText("");
    await expect(alerts).toBeEmpty();

    // Alice, payée 1h30, entre sans alerte de durée : le groupe n'a pas de cours.
    // La ligne de répartition apparaît à sa place réservée : le champ d'ajout ne bouge pas.
    const before = await search(page).boundingBox();
    await search(page).fill("alice");
    await page.getByRole("option", { name: /^Test Alice/ }).click();
    await expect(page.getByTestId("group-size")).toHaveText("2 élèves");
    await expect(breakdown).toHaveText("1 fille · 1 adulte");
    await expect(alerts).toBeEmpty();
    const after = await search(page).boundingBox();
    expect(before).not.toBeNull();
    expect(after?.y).toBe(before?.y);
  });
});
