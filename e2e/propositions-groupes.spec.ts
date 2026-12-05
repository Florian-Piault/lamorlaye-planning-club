import { expect, type Locator, type Page, test } from "@playwright/test";
import { GROUPS_PROPOSALS_PATH } from "../src/features/planning/navigation";
import type { SeedPlanning } from "../src/test/e2e";
import {
  createSeason,
  fixToday,
  goToPlanning,
  lesson,
  openFilters,
  readLessons,
  seedPlanning,
  toolbar,
} from "./support/planning";
import { visit } from "./support/screens";

/**
 * « Proposer pour les groupes sans cours » (lot L29, docs/SPECS.md §7 bis,
 * mode global) : une proposition par groupe sans cours, du plus contraint au
 * moins contraint, à accepter ou écarter ligne par ligne ; les non placés
 * ensuite.
 *
 * « Tennis loisir » (Hugo, mercredi 14h–15h) n'a qu'un créneau : traité avant
 * « Mini tennis » bien qu'il vienne après lui par ordre alphabétique, il prend
 * le mercredi 14h avec Julie sur le Court 1. « Mini tennis » (mercredi 14h–17h,
 * sauf Noé, le jeudi) obtient alors le même créneau avec Karim sur le Court 2,
 * Noé indisponible. Dans l'ordre alphabétique, ce serait l'inverse : « Mini
 * tennis » avec Julie sur le Court 1. « Adultes » ne vient que le lundi, sans
 * moniteur ; « Compétition » n'a pas d'élève ; « Perfectionnement » a déjà son
 * cours.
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
    { name: "Mini tennis", maxSize: 8, students: ["Léa", "Tom", "Zoé", "Noé"] },
    { name: "Tennis loisir", maxSize: 8, students: ["Hugo"] },
    { name: "Adultes", students: ["Anne", "Paul"] },
    { name: "Compétition", students: [] },
    { name: "Perfectionnement", students: ["Inès"] },
  ],
  lessons: [
    {
      weekday: 6,
      startTime: "10:00",
      durationMinutes: 60,
      court: "Court 1",
      group: "Perfectionnement",
      instructor: "Julie",
    },
  ],
  studentAvailability: {
    Léa: [[3, "14:00", "17:00"]],
    Tom: [[3, "14:00", "17:00"]],
    Zoé: [[3, "14:00", "17:00"]],
    Noé: [[4, "10:00", "11:00"]],
    Hugo: [[3, "14:00", "15:00"]],
    Anne: [[1, "18:00", "21:00"]],
    Paul: [[1, "18:00", "21:00"]],
  },
  studentDetails: {
    Léa: { category: "child", paidMinutes: 60 },
    Tom: { category: "child", paidMinutes: 60 },
    Zoé: { category: "child", paidMinutes: 60 },
    Noé: { category: "child", paidMinutes: 60 },
    Hugo: { category: "child", paidMinutes: 60 },
    Anne: { category: "adult", paidMinutes: 90 },
    Paul: { category: "adult", paidMinutes: 90 },
  },
};

const ADULTS_REASON =
  "Adultes — Aucun créneau ne convient : aucun moniteur disponible quand les élèves peuvent venir. Complétez les disponibilités des moniteurs.";
const EMPTY_REASON =
  "Compétition — Aucun élève dans le groupe : ajoutez ses élèves avant de placer son cours.";
const NOE_UNAVAILABLE =
  "Noé Test (Mini tennis) — indisponible sur le créneau proposé à son groupe.";

const loisir = {
  group: "Tennis loisir",
  instructor: "Julie",
  court: "Court 1",
  weekday: 3,
  startTime: "14:00",
  durationMinutes: 60,
};
const mini = {
  group: "Mini tennis",
  instructor: "Karim",
  court: "Court 2",
  weekday: 3,
  startTime: "14:00",
  durationMinutes: 60,
};

async function openClub(page: Page, spec: SeedPlanning = club) {
  await fixToday(page);
  await createSeason(page);
  await seedPlanning(page, spec);
}

/** Bouton de la barre du planning habituel. */
function proposeButton(page: Page): Locator {
  return page
    .getByTestId("mode-bar")
    .getByRole("button", { name: "Proposer pour les groupes sans cours" });
}

async function openDialog(page: Page): Promise<Locator> {
  await proposeButton(page).click();
  const dialog = groupsDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

function groupsDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: "Proposer pour les groupes sans cours" });
}

function rows(dialog: Locator): Locator {
  return dialog.getByTestId("group-proposal");
}

function row(dialog: Locator, group: string): Locator {
  return rows(dialog).filter({
    has: dialog.page().getByRole("cell", { name: group, exact: true }),
  });
}

function unplaced(dialog: Locator): Locator {
  return dialog.getByRole("list", { name: "Non placés" }).getByRole("listitem");
}

/** Lignes de la liste des groupes qui portent « Aucun cours ». */
async function groupsWithoutLesson(page: Page): Promise<Locator> {
  await visit(page, "/#/referentiels/groupes");
  const table = page.getByRole("table", { name: "Groupes" });
  await expect(table).toBeVisible();
  return table.locator("tbody tr").filter({ has: page.getByTestId("no-lesson") });
}

test.describe("propositions pour les groupes sans cours", () => {
  test("le groupe le plus contraint d'abord ; accepter deux lignes crée deux cours, « Annuler » retire le dernier", async ({
    page,
  }) => {
    await openClub(page);
    await goToPlanning(page);
    const dialog = await openDialog(page);

    // Une ligne par groupe placé, le plus contraint en tête (pas l'ordre alphabétique) ;
    // « Perfectionnement » a son cours.
    await expect(rows(dialog)).toHaveCount(2);
    await expect(rows(dialog).nth(0).getByRole("cell")).toHaveText([
      "Tennis loisir",
      "Mercredi 14:00–15:00",
      "Court 1 · Julie Test",
      "Tous les élèves disponibles",
      "AccepterÉcarter",
    ]);
    // Julie et le Court 1 sont pris par « Tennis loisir » : Karim, Court 2.
    await expect(rows(dialog).nth(1).getByRole("cell")).toHaveText([
      "Mini tennis",
      "Mercredi 14:00–15:00",
      "Court 2 · Karim Test",
      "1 élève indisponible : Noé Test",
      "AccepterÉcarter",
    ]);
    // Le focus est sur la première décision.
    await expect(dialog.getByRole("button", { name: "Accepter : Tennis loisir" })).toBeFocused();

    // Non placés : le groupe sans élève, le groupe sans créneau, puis l'élève indisponible.
    await expect(unplaced(dialog)).toHaveText([EMPTY_REASON, ADULTS_REASON, NOE_UNAVAILABLE]);

    await dialog.getByRole("button", { name: "Accepter : Tennis loisir" }).click();
    await expect(row(dialog, "Tennis loisir")).toHaveAttribute("data-status", "accepted");
    await expect(row(dialog, "Tennis loisir")).toContainText("Cours créé");
    // Le focus passe à la ligne suivante.
    await expect(dialog.getByRole("button", { name: "Accepter : Mini tennis" })).toBeFocused();
    await dialog.getByRole("button", { name: "Accepter : Mini tennis" }).click();
    await expect(row(dialog, "Mini tennis")).toHaveAttribute("data-status", "accepted");

    await expect.poll(() => readLessons(page)).toEqual(expect.arrayContaining([loisir, mini]));
    expect(await readLessons(page)).toHaveLength(3);

    await dialog.getByRole("button", { name: "Fermer", exact: true }).last().click();
    await expect(dialog).toBeHidden();
    await expect(lesson(page, "Tennis loisir")).toBeVisible();
    await expect(lesson(page, "Mini tennis")).toBeVisible();

    // « Annuler » (§5.3) retire le dernier cours créé.
    await toolbar(page).getByRole("button", { name: "Annuler", exact: true }).click();
    await expect(lesson(page, "Mini tennis")).toHaveCount(0);
    await expect(lesson(page, "Tennis loisir")).toBeVisible();
    await expect.poll(() => readLessons(page)).not.toContainEqual(mini);
    expect(await readLessons(page)).toContainEqual(loisir);

    // Le groupe accepté quitte « Aucun cours » ; celui dont le cours est annulé y revient.
    const withoutLesson = await groupsWithoutLesson(page);
    await expect(withoutLesson.getByRole("link")).toHaveText([
      "Adultes",
      "Compétition",
      "Mini tennis",
    ]);
  });

  test("« Annuler cette action » du toast, fenêtre ouverte, rend la ligne acceptable", async ({
    page,
  }) => {
    await openClub(page);
    await goToPlanning(page);
    const dialog = await openDialog(page);
    await dialog.getByRole("button", { name: "Accepter : Tennis loisir" }).click();
    await expect(row(dialog, "Tennis loisir")).toHaveAttribute("data-status", "accepted");
    await expect.poll(async () => (await readLessons(page)).length).toBe(2);

    await page.getByTestId("toast").getByRole("button", { name: "Annuler cette action" }).click();
    // Le cours est retiré : la ligne redevient « Accepter », la base revient à son cours d'origine.
    await expect(row(dialog, "Tennis loisir")).toHaveAttribute("data-status", "pending");
    await expect(dialog.getByRole("button", { name: "Accepter : Tennis loisir" })).toBeVisible();
    await expect.poll(async () => (await readLessons(page)).length).toBe(1);
    expect((await readLessons(page)).map((l) => l.group)).toEqual(["Perfectionnement"]);

    // Accepter à nouveau recrée le cours.
    await dialog.getByRole("button", { name: "Accepter : Tennis loisir" }).click();
    await expect(row(dialog, "Tennis loisir")).toHaveAttribute("data-status", "accepted");
    await expect.poll(() => readLessons(page)).toContainEqual(loisir);
  });

  test("écarter une ligne ne crée rien et retire ses élèves des non placés ; rouverte, la fenêtre ne traite que les groupes encore sans cours", async ({
    page,
  }) => {
    await openClub(page);
    await goToPlanning(page);
    const dialog = await openDialog(page);
    await expect(unplaced(dialog)).toContainText([NOE_UNAVAILABLE]);
    await dialog.getByRole("button", { name: "Écarter : Mini tennis" }).click();
    await expect(row(dialog, "Mini tennis")).toHaveAttribute("data-status", "dismissed");
    await expect(row(dialog, "Mini tennis")).toContainText("Écartée");
    // Plus de proposition pour « Mini tennis » : Noé n'est plus indisponible sur un créneau proposé.
    await expect(unplaced(dialog)).toHaveText([EMPTY_REASON, ADULTS_REASON]);
    await expect(dialog.getByRole("button", { name: "Accepter : Tennis loisir" })).toBeFocused();
    await dialog.getByRole("button", { name: "Accepter : Tennis loisir" }).click();
    // Plus aucune ligne à traiter : le focus passe à « Fermer ».
    await expect(dialog.getByRole("button", { name: "Fermer", exact: true }).last()).toBeFocused();
    await expect
      .poll(async () => (await readLessons(page)).map((l) => l.group))
      .toEqual(expect.arrayContaining(["Tennis loisir"]));
    expect((await readLessons(page)).map((l) => l.group)).not.toContain("Mini tennis");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Rouverte, la fenêtre recalcule : seul « Mini tennis » reste à placer.
    await openDialog(page);
    await expect(rows(dialog)).toHaveCount(1);
    await expect(rows(dialog).nth(0).getByRole("cell").first()).toHaveText("Mini tennis");
    await dialog.getByRole("button", { name: "Accepter : Mini tennis" }).click();
    await expect(row(dialog, "Mini tennis")).toHaveAttribute("data-status", "accepted");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Restent « Adultes » et « Compétition » : aucune ligne, et leurs raisons à l'écran.
    await openDialog(page);
    await expect(unplaced(dialog)).toHaveText([EMPTY_REASON, ADULTS_REASON]);
    await expect(rows(dialog)).toHaveCount(0);
  });

  test("à l'ouverture, le toast d'une commande antérieure est fermé : son « Annuler cette action » ne s'applique pas depuis la fenêtre", async ({
    page,
  }) => {
    await openClub(page);
    await goToPlanning(page);
    // Le cours de « Perfectionnement » est supprimé : le toast propose de l'annuler.
    await lesson(page, "Perfectionnement").click();
    await page.keyboard.press("Delete");
    await expect(lesson(page, "Perfectionnement")).toHaveCount(0);
    const undoToast = page
      .getByTestId("toast")
      .getByRole("button", { name: "Annuler cette action" });
    await expect(undoToast).toBeVisible();

    const dialog = await openDialog(page);
    // Le toast est fermé : rien ne peut annuler la suppression depuis la fenêtre.
    await expect(undoToast).toHaveCount(0);
    // Les propositions sont calculées sans ce cours : « Perfectionnement » est à placer.
    await expect(row(dialog, "Perfectionnement")).toHaveAttribute("data-status", "pending");
    await expect.poll(async () => (await readLessons(page)).length).toBe(0);

    // Seule une acceptation faite dans la fenêtre s'annule depuis son toast.
    await dialog.getByRole("button", { name: "Accepter : Tennis loisir" }).click();
    await expect(row(dialog, "Tennis loisir")).toHaveAttribute("data-status", "accepted");
    await undoToast.click();
    await expect(row(dialog, "Tennis loisir")).toHaveAttribute("data-status", "pending");
    await expect(row(dialog, "Perfectionnement")).toHaveAttribute("data-status", "pending");
    await expect.poll(async () => (await readLessons(page)).length).toBe(0);
  });

  test("ouvrir la fenêtre ferme le panneau de cours, après « Abandonner » si sa saisie a changé", async ({
    page,
  }) => {
    await openClub(page);
    await goToPlanning(page);
    await page.keyboard.press("ControlOrMeta+n");
    const form = page.getByRole("form", { name: "Nouveau cours" });
    await expect(form).toBeVisible();
    await form.getByLabel("Jour", { exact: false }).selectOption({ label: "Mercredi" });

    await proposeButton(page).click();
    const discard = page.getByRole("dialog", { name: "Abandonner les modifications ?" });
    await discard.getByRole("button", { name: "Abandonner" }).click();
    const dialog = groupsDialog(page);
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(form).toHaveCount(0);

    // Saisie intacte : le panneau se ferme aussi, sans confirmation.
    await page.keyboard.press("ControlOrMeta+n");
    await expect(form).toBeVisible();
    await openDialog(page);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(form).toHaveCount(0);
  });

  test("tous les groupes ayant un cours, la fenêtre le dit", async ({ page }) => {
    await openClub(page, {
      courts: club.courts,
      instructors: club.instructors,
      groups: club.groups.filter((g) => g.name === "Perfectionnement"),
      lessons: club.lessons,
    });
    await goToPlanning(page);
    const dialog = await openDialog(page);
    await expect(dialog.getByRole("list", { name: "Message des propositions" })).toHaveText(
      "Tous les groupes ont un cours au planning habituel.",
    );
    await expect(rows(dialog)).toHaveCount(0);
    await expect(dialog.getByRole("list", { name: "Non placés" })).toHaveCount(0);
  });

  test("la navigation vers le planning avec le paramètre d'ouverture ouvre la fenêtre, sur le planning habituel", async ({
    page,
  }) => {
    await openClub(page);
    await goToPlanning(page);
    await page
      .getByRole("group", { name: "Mode d'affichage" })
      .getByRole("button", { name: "Une semaine précise" })
      .click();
    const modeBar = page.getByTestId("mode-bar");
    await expect(modeBar).not.toHaveAttribute("data-mode", "type");
    // Le bouton est celui du planning habituel : la navigation reste possible depuis une semaine précise.
    await expect(proposeButton(page)).toHaveCount(0);

    await visit(page, "/#/referentiels/groupes");
    await expect(page.getByRole("table", { name: "Groupes" })).toBeVisible();
    await visit(page, `/#${GROUPS_PROPOSALS_PATH}`);
    const dialog = groupsDialog(page);
    await expect(dialog).toBeVisible();
    await expect(rows(dialog)).toHaveCount(2);
    await expect(modeBar).toHaveAttribute("data-mode", "type");
    // Le paramètre est retiré de l'adresse : la fenêtre ne s'ouvre qu'une fois.
    await expect.poll(() => page.evaluate(() => window.location.hash)).toBe("#/planning");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("en consultation seule, le bouton est absent et le paramètre d'ouverture sans effet", async ({
    page,
  }) => {
    await openClub(page);
    await page.getByRole("button", { name: "Nouvelle saison" }).click();
    const create = page.getByRole("dialog", { name: "Nouvelle saison" });
    await create.getByRole("button", { name: "Dupliquer la saison" }).click();
    await expect(create).toBeHidden();
    await page
      .getByLabel("Saison affichée", { exact: true })
      .selectOption({ label: "2026-2027 (terminée)" });
    await expect(page.getByTestId("read-only-banner")).toBeVisible();

    await visit(page, `/#${GROUPS_PROPOSALS_PATH}`);
    await expect(page.getByTestId("planning-read-only")).toBeVisible();
    await expect(proposeButton(page)).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => window.location.hash)).toBe("#/planning");
    // Étape observable postérieure au rendu qui a lu le paramètre : le menu « Filtres »
    // s'ouvre (nouveau rendu), puis le délai réel de l'interface est passé.
    const menu = await openFilters(page);
    await expect(menu).toBeVisible();
    // biome-ignore lint/plugin: prouve une absence après le délai réel de l'interface.
    await page.waitForTimeout(500);
    await expect(groupsDialog(page)).toBeHidden();
  });
});
