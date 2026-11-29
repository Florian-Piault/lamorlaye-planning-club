import { expect, type Locator, type Page, test } from "@playwright/test";
import type { SeedPlanning } from "../src/test/e2e";
import {
  createSeason,
  fixToday,
  goToPlanning,
  lesson,
  openFilters,
  readLessons,
  seedPlanning,
} from "./support/planning";
import { visit } from "./support/screens";

/**
 * Propositions de créneaux pour un groupe (lot L28, docs/SPECS.md §7 bis) :
 * « Proposer des créneaux », depuis la page du groupe ou depuis la grille
 * (groupe choisi dans le filtre), liste les créneaux de la semaine type
 * classés ; en choisir un ouvre « Nouveau cours » pré-rempli, que l'on
 * enregistre soi-même.
 *
 * Les trois élèves de « Mini tennis » (enfants, 1h payée) sont disponibles le
 * mercredi de 14h à 17h. Le Court 1 est pris le mercredi à 14h par
 * « Initiation » avec Karim : la meilleure proposition est le mercredi à 14h,
 * sur le Court 2, avec Julie. Les élèves d'« Adultes » ne viennent que le
 * lundi, où aucun moniteur n'est disponible.
 */
const club: SeedPlanning = {
  courts: [
    { name: "Court 1", kind: "indoor" },
    { name: "Court 2", kind: "outdoor" },
  ],
  instructors: [
    {
      firstName: "Julie",
      lastName: "Test",
      initials: "JT",
      color: "#1D4ED8",
      availability: [
        [3, "09:00", "19:00"],
        [6, "09:00", "13:00"],
      ],
    },
    {
      firstName: "Karim",
      lastName: "Test",
      initials: "KT",
      color: "#C2410C",
      availability: [[3, "09:00", "19:00"]],
    },
  ],
  groups: [
    { name: "Mini tennis", maxSize: 8, students: ["Léa", "Tom", "Zoé"] },
    { name: "Initiation", maxSize: 8, students: ["Hugo"] },
    { name: "Adultes", students: ["Anne", "Paul"] },
  ],
  lessons: [
    {
      weekday: 3,
      startTime: "14:00",
      durationMinutes: 60,
      court: "Court 1",
      group: "Initiation",
      instructor: "Karim",
    },
  ],
  studentAvailability: {
    Léa: [[3, "14:00", "17:00"]],
    Tom: [[3, "14:00", "17:00"]],
    Zoé: [[3, "14:00", "17:00"]],
    Anne: [[1, "18:00", "21:00"]],
    Paul: [[1, "18:00", "21:00"]],
  },
  studentDetails: {
    Léa: { category: "child", paidMinutes: 60 },
    Tom: { category: "child", paidMinutes: 60 },
    Zoé: { category: "child", paidMinutes: 60 },
    Anne: { category: "adult", paidMinutes: 90 },
    Paul: { category: "adult", paidMinutes: 90 },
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

/** Position à l'écran, pour vérifier que rien ne bouge. */
async function position(locator: Locator) {
  const box = await locator.boundingBox();
  return { x: box?.x, y: box?.y };
}

/** Saison duplicée, puis la saison d'origine, terminée, affichée en consultation seule. */
async function showFinishedSeason(page: Page) {
  await page.getByRole("button", { name: "Nouvelle saison" }).click();
  const dialog = page.getByRole("dialog", { name: "Nouvelle saison" });
  await dialog.getByRole("button", { name: "Dupliquer la saison" }).click();
  await expect(dialog).toBeHidden();
  await page
    .getByLabel("Saison affichée", { exact: true })
    .selectOption({ label: "2026-2027 (terminée)" });
  await expect(page.getByTestId("read-only-banner")).toBeVisible();
}

function proposalsDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: "Proposer des créneaux" });
}

function proposals(dialog: Locator): Locator {
  return dialog.getByRole("list", { name: "Propositions", exact: true }).getByRole("button");
}

/** Option choisie d'une liste du panneau « Nouveau cours ». */
function chosen(form: Locator, label: string): Locator {
  return form.getByLabel(label, { exact: true }).locator("option:checked");
}

test.describe("propositions de créneaux pour un groupe", () => {
  test("depuis la page du groupe, la proposition en tête convient à tous ; la choisir pré-remplit « Nouveau cours », enregistré sans avertissement", async ({
    page,
  }) => {
    await openGroup(page, "Mini tennis");
    await page.getByRole("button", { name: "Proposer des créneaux" }).click();
    const dialog = proposalsDialog(page);
    await expect(dialog).toBeVisible();
    // Ouverte pendant la lecture des données, la fenêtre met ensuite le focus sur « Durée ».
    await expect(dialog.getByLabel("Durée", { exact: true })).toBeFocused();
    // Durée payée par les élèves (1h) ; groupe d'enfants : mercredi et samedi en priorité.
    await expect(dialog.getByLabel("Durée", { exact: true }).locator("option:checked")).toHaveText(
      "1 h",
    );
    await expect(dialog.getByTestId("proposals-priority")).toHaveText(
      "Groupe d'enfants : mercredi et samedi en priorité.",
    );
    const list = proposals(dialog);
    await expect(list.first()).toHaveText(
      "1. Mercredi 14:00–15:00 · Court 2 · Julie TestTous les élèves disponibles",
    );
    // Neuf départs possibles entre 14h et 16h, tous le mercredi.
    await expect(list).toHaveCount(9);
    await expect(list.last()).toHaveText(
      "9. Mercredi 16:00–17:00 · Court 1 · Julie TestTous les élèves disponibles",
    );

    await list.first().click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("mode-bar")).toHaveAttribute("data-mode", "type");
    const form = page.getByRole("form", { name: "Nouveau cours" });
    await expect(form).toBeVisible();
    await expect(form.getByLabel("Groupe", { exact: true })).toBeFocused();
    await expect(chosen(form, "Groupe")).toHaveText("Mini tennis (3/8)");
    await expect(chosen(form, "Moniteur")).toHaveText("● Julie Test");
    await expect(chosen(form, "Jour")).toHaveText("Mercredi");
    await expect(chosen(form, "Court")).toHaveText("Court 2");
    await expect(chosen(form, "Début")).toHaveText("14:00");
    await expect(chosen(form, "Durée")).toHaveText("1 h");
    await expect(form.getByRole("list", { name: "Avertissements du créneau" })).toBeEmpty();

    await form.getByRole("button", { name: /^Créer le cours/ }).click();
    await expect(form).toBeHidden();
    expect(await readLessons(page)).toContainEqual({
      group: "Mini tennis",
      instructor: "Julie",
      court: "Court 2",
      weekday: 3,
      startTime: "14:00",
      durationMinutes: 60,
    });
    await expect(lesson(page, "Mini tennis")).toBeVisible();
    await expect(lesson(page, "Mini tennis")).not.toHaveAttribute("data-warning", "true");
    await expect(page.getByRole("heading", { name: "Avertissements (0)" })).toBeVisible();
    // La proposition n'est ouverte qu'une fois : revenir au planning par l'historique ne la rouvre pas.
    await page.goBack();
    await expect(page.getByRole("heading", { name: "Mini tennis", exact: true })).toBeVisible();
    await page.goForward();
    await expect(page.getByTestId("planning-board")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Avertissements (0)" })).toBeVisible();
    await expect(page.getByRole("form", { name: "Nouveau cours" })).toHaveCount(0);
  });

  test("depuis la grille, le groupe choisi dans le filtre ; la durée se change avant de choisir", async ({
    page,
  }) => {
    await fixToday(page);
    await createSeason(page);
    await seedPlanning(page, club);
    await goToPlanning(page);
    let menu = await openFilters(page);
    const propose = menu.getByRole("button", { name: "Proposer des créneaux" });
    // Sans groupe choisi : grisé, avec sa raison.
    await expect(propose).toHaveAttribute("aria-disabled", "true");
    await expect(menu.getByText("Choisissez d'abord un groupe")).toBeVisible();
    await menu
      .getByLabel("Filtrer par groupe", { exact: true })
      .selectOption({ label: "Mini tennis" });
    await expect(propose).not.toHaveAttribute("aria-disabled");
    await propose.click();
    const dialog = proposalsDialog(page);
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("Créneaux du planning habituel pour Mini tennis");
    const duration = dialog.getByLabel("Durée", { exact: true });
    await expect(duration).toBeFocused();
    const list = proposals(dialog);
    await expect(list).toHaveCount(9);
    const top = await position(duration);
    // 3 h : une seule proposition ; la fenêtre, ancrée en haut, ne bouge pas.
    await duration.selectOption({ label: "3 h" });
    await expect(list).toHaveCount(1);
    expect(await position(duration)).toEqual(top);
    await duration.selectOption({ label: "1 h 30" });
    await expect(list.first()).toHaveText(
      "1. Mercredi 14:00–15:30 · Court 2 · Julie TestTous les élèves disponibles",
    );
    await expect(list).toHaveCount(7);

    await list.nth(1).click();
    await expect(dialog).toBeHidden();
    const form = page.getByRole("form", { name: "Nouveau cours" });
    // Le focus passe au premier champ du panneau, prêt à vérifier.
    await expect(form.getByLabel("Groupe", { exact: true })).toBeFocused();
    await expect(chosen(form, "Début")).toHaveText("14:15");
    await expect(chosen(form, "Durée")).toHaveText("1 h 30");
    await expect(chosen(form, "Court")).toHaveText("Court 2");
    await expect(chosen(form, "Groupe")).toHaveText("Mini tennis (3/8)");
    // Le menu « Filtres » garde le groupe choisi.
    menu = await openFilters(page);
    await expect(
      menu.getByLabel("Filtrer par groupe", { exact: true }).locator("option:checked"),
    ).toHaveText("Mini tennis");
  });

  test("sans moniteur disponible quand les élèves peuvent venir, aucune proposition et la raison", async ({
    page,
  }) => {
    await openGroup(page, "Adultes");
    await page.getByRole("button", { name: "Proposer des créneaux" }).click();
    const dialog = proposalsDialog(page);
    await expect(dialog.getByLabel("Durée", { exact: true }).locator("option:checked")).toHaveText(
      "1 h 30",
    );
    await expect(dialog.getByRole("list", { name: "Message des propositions" })).toHaveText(
      "Aucun créneau ne convient : aucun moniteur disponible quand les élèves peuvent venir. Complétez les disponibilités des moniteurs.",
    );
    await expect(dialog.getByRole("list", { name: "Propositions", exact: true })).toHaveCount(0);
    await dialog.getByRole("button", { name: "Fermer", exact: true }).first().click();
    await expect(dialog).toBeHidden();
    // Fermer sans choisir : on reste sur la page du groupe.
    await expect(page.getByRole("heading", { name: "Adultes", exact: true })).toBeVisible();
  });
  test("depuis une semaine précise, choisir une proposition revient au planning habituel ; Échap rend le focus à « Filtres »", async ({
    page,
  }) => {
    await fixToday(page);
    await createSeason(page);
    await seedPlanning(page, club);
    await goToPlanning(page);
    await page
      .getByRole("group", { name: "Mode d'affichage" })
      .getByRole("button", { name: "Une semaine précise" })
      .click();
    const modeBar = page.getByTestId("mode-bar");
    await expect(modeBar).not.toHaveAttribute("data-mode", "type");

    const menu = await openFilters(page);
    await menu
      .getByLabel("Filtrer par groupe", { exact: true })
      .selectOption({ label: "Mini tennis" });
    await menu.getByRole("button", { name: "Proposer des créneaux" }).click();
    const dialog = proposalsDialog(page);
    await expect(dialog).toBeVisible();
    // Le menu s'est refermé : fermer la fenêtre rend le focus au bouton « Filtres ».
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: /^Filtres/ })).toBeFocused();
    await expect(modeBar).not.toHaveAttribute("data-mode", "type");

    const again = await openFilters(page);
    await again.getByRole("button", { name: "Proposer des créneaux" }).click();
    await proposals(dialog).first().click();
    await expect(dialog).toBeHidden();
    await expect(modeBar).toHaveAttribute("data-mode", "type");
    const form = page.getByRole("form", { name: "Nouveau cours" });
    await expect(chosen(form, "Jour")).toHaveText("Mercredi");
    await expect(chosen(form, "Début")).toHaveText("14:00");
    await expect(chosen(form, "Court")).toHaveText("Court 2");
  });

  test("en consultation seule, « Proposer des créneaux » est absent de la page du groupe et du menu « Filtres »", async ({
    page,
  }) => {
    await fixToday(page);
    await createSeason(page);
    await seedPlanning(page, club);
    await showFinishedSeason(page);
    await visit(page, "/#/referentiels/groupes");
    await page.getByRole("link", { name: "Mini tennis", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Mini tennis", exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Proposer des créneaux" })).toHaveCount(0);

    await goToPlanning(page);
    await expect(page.getByTestId("planning-read-only")).toBeVisible();
    const menu = await openFilters(page);
    await menu
      .getByLabel("Filtrer par groupe", { exact: true })
      .selectOption({ label: "Mini tennis" });
    await expect(menu.getByRole("button", { name: "Effacer les filtres" })).toBeEnabled();
    await expect(menu.getByRole("button", { name: "Proposer des créneaux" })).toHaveCount(0);
  });
});
