import { expect, type Page, test } from "@playwright/test";
import type { SeedPlanning } from "../src/test/e2e";
import { createSeason, goToPlanning, lesson, readLessons, seedPlanning } from "./support/planning";

/**
 * Limite de courts simultanés (lot L27, docs/SPECS.md §3.1 et §7, contrôle 8) :
 * le réglage « Courts réservés aux cours » de la saison fait avertir chaque
 * cours quand plus de courts sont occupés en même temps ; l'enregistrement
 * reste possible. Réglage vide : pas de contrôle.
 */

const wednesday = (court: string, group: string, instructor: string) => ({
  weekday: 3,
  startTime: "14:00",
  durationMinutes: 60,
  court,
  group,
  instructor,
});

const monitor = (firstName: string, initials: string, color: string) => ({
  firstName,
  lastName: "Test",
  initials,
  color,
  availability: [[3, "09:00", "19:00"]] as [number, string, string][],
});

/** Trois courts, trois moniteurs disponibles le mercredi, deux cours le mercredi à 14h. */
const club: SeedPlanning = {
  courts: [
    { name: "Court 1", kind: "indoor" },
    { name: "Court 2", kind: "outdoor" },
    { name: "Court 3", kind: "outdoor" },
  ],
  instructors: [
    monitor("Julie", "JT", "#1D4ED8"),
    monitor("Karim", "KT", "#C2410C"),
    monitor("Marc", "MT", "#7E22CE"),
  ],
  groups: [
    { name: "Mini tennis", maxSize: 8, students: ["Léa"] },
    { name: "Initiation", maxSize: 8, students: ["Tom"] },
    { name: "Adultes", maxSize: 8, students: ["Anne"] },
  ],
  lessons: [
    wednesday("Court 1", "Mini tennis", "Julie"),
    wednesday("Court 2", "Initiation", "Karim"),
  ],
};

const LIMIT = "3 courts occupés en même temps (2 réservés aux cours)";

async function setReservedCourts(page: Page, value: string) {
  const form = page.getByRole("form", { name: "Saison" });
  const field = form.getByLabel("Courts réservés aux cours", { exact: true });
  await field.fill(value);
  await form.getByRole("button", { name: "Enregistrer" }).click();
  await expect(page.getByTestId("toast")).toHaveText("Modifications enregistrées.");
  await expect(field).toHaveValue(value);
}

function warnings(page: Page) {
  return page.getByRole("list", { name: "Avertissements" });
}

test.describe("courts réservés aux cours", () => {
  test("un 3e cours en même temps est signalé sur les trois cours, et enregistré", async ({
    page,
  }) => {
    await createSeason(page);
    await setReservedCourts(page, "2");
    await seedPlanning(page, club);
    await goToPlanning(page);
    // Deux cours sur deux courts : la limite est respectée.
    await expect(page.getByRole("heading", { name: "Avertissements (0)" })).toBeVisible();

    await page.getByRole("button", { name: "Nouveau cours" }).click();
    const form = page.getByRole("form", { name: /^Nouveau cours/ });
    await form.getByLabel("Jour", { exact: false }).selectOption({ label: "Mercredi" });
    await form.getByLabel("Court", { exact: true }).selectOption({ label: "Court 3" });
    await form.getByLabel("Début", { exact: true }).selectOption("14:00");
    await form.getByLabel("Groupe", { exact: true }).selectOption({ label: "Adultes (1/8)" });
    await form.getByLabel("Moniteur", { exact: true }).selectOption({ label: "● Marc Test" });
    // Aperçu avant l'enregistrement, qui reste possible.
    await expect(form.getByRole("list", { name: "Avertissements du créneau" })).toHaveText(LIMIT);
    await form.getByRole("button", { name: /^Créer le cours/ }).click();
    await expect(form).toBeHidden();
    expect(await readLessons(page)).toHaveLength(3);

    await expect(page.getByRole("heading", { name: "Avertissements (3)" })).toBeVisible();
    await expect(warnings(page).getByRole("button")).toHaveText([
      `Mer 14h00 · Mini tennis⚠ ${LIMIT}`,
      `Mer 14h00 · Initiation⚠ ${LIMIT}`,
      `Mer 14h00 · Adultes⚠ ${LIMIT}`,
    ]);
    await expect(lesson(page, "Adultes")).toHaveAttribute("data-warning", "true");
  });

  test("sans réglage, trois cours en même temps ne sont pas signalés", async ({ page }) => {
    await createSeason(page);
    await expect(
      page
        .getByRole("form", { name: "Saison" })
        .getByLabel("Courts réservés aux cours", { exact: true }),
    ).toHaveValue("");
    await seedPlanning(page, {
      ...club,
      lessons: [...club.lessons, wednesday("Court 3", "Adultes", "Marc")],
    });
    await goToPlanning(page);
    await expect(lesson(page, "Adultes")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Avertissements (0)" })).toBeVisible();
    await expect(page.getByText(/courts occupés en même temps/)).toHaveCount(0);
  });
});
