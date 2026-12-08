import { expect, type Page, test } from "@playwright/test";
import { createSeason, fixToday, seedPlanning } from "./support/planning";
import { visit } from "./support/screens";

/**
 * Tranche d'âge des niveaux (lot L33, docs/SPECS.md §3.4, §3.5, §3.5 bis, §7) :
 * saisie dans l'onglet Niveaux ; pré-remplissage de la tranche d'un nouveau
 * groupe, sans toucher aux groupes existants ; dans la fiche élève, tranche
 * affichée dans la liste « Niveau », niveau proposé d'après l'âge et
 * avertissement non bloquant. Âge au début de la saison (01/09/2026).
 */

test.beforeEach(async ({ page }) => {
  await fixToday(page);
});

/** Saisit la tranche d'un niveau depuis l'onglet Niveaux. */
async function setLevelRange(page: Page, label: string, minAge: string, maxAge: string) {
  await visit(page, "/#/referentiels/niveaux");
  await page.getByRole("button", { name: `Modifier ${label}`, exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Modifier le niveau" });
  await dialog.getByLabel("Âge minimum", { exact: true }).fill(minAge);
  await dialog.getByLabel("Âge maximum", { exact: true }).fill(maxAge);
  await dialog.getByRole("button", { name: "Enregistrer" }).click();
  await expect(dialog).toBeHidden();
}

async function newStudent(page: Page) {
  await visit(page, "/#/referentiels/eleves");
  await page.getByRole("button", { name: "Nouvel élève" }).click();
  const dialog = page.getByRole("dialog", { name: "Nouvel élève" });
  await dialog.getByLabel("Prénom", { exact: true }).fill("Léa");
  await dialog.getByLabel("Nom", { exact: true }).fill("Martin");
  await dialog.getByLabel("Téléphone", { exact: true }).fill("0611223344");
  return dialog;
}

test.describe("tranche d'âge des niveaux", () => {
  test("la tranche saisie sur Baby tennis pré-remplit un nouveau groupe, sans changer les groupes existants", async ({
    page,
  }) => {
    await createSeason(page);
    await seedPlanning(page, {
      courts: [],
      instructors: [],
      groups: [{ name: "Baby existant", level: "Baby tennis", students: [] }],
      lessons: [],
    });

    // Un minimum supérieur au maximum est refusé, comme pour un groupe.
    await visit(page, "/#/referentiels/niveaux");
    await page.getByRole("button", { name: "Modifier Baby tennis", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Modifier le niveau" });
    await dialog.getByLabel("Âge minimum", { exact: true }).fill("5");
    await dialog.getByLabel("Âge maximum", { exact: true }).fill("4");
    await dialog.getByRole("button", { name: "Enregistrer" }).click();
    await expect(
      dialog.getByText("L'âge maximum doit être supérieur à l'âge minimum."),
    ).toBeVisible();
    await dialog.getByLabel("Âge minimum", { exact: true }).fill("3");
    await dialog.getByRole("button", { name: "Enregistrer" }).click();
    await expect(dialog).toBeHidden();

    // La liste des niveaux affiche la tranche ; un niveau sans tranche n'affiche rien de plus.
    const items = page.getByRole("list", { name: "Niveaux" }).getByTestId("sortable-item");
    await expect(items.filter({ hasText: "Baby tennis" })).toContainText("Baby tennis · 3–4 ans");
    await expect(items.filter({ hasText: "Mini tennis" })).not.toContainText("·");

    // Nouveau groupe Baby tennis : 3–4 ans pré-rempli, et modifiable.
    await visit(page, "/#/referentiels/groupes");
    await page.getByRole("button", { name: "Nouveau groupe" }).click();
    const form = page.getByRole("dialog", { name: "Nouveau groupe" });
    const minAge = form.getByLabel("Âge minimum", { exact: true });
    const maxAge = form.getByLabel("Âge maximum", { exact: true });
    await form.getByLabel("Nom", { exact: true }).fill("Baby mercredi");
    await form.getByLabel("Niveau", { exact: true }).selectOption({ label: "Baby tennis" });
    await expect(minAge).toHaveValue("3");
    await expect(maxAge).toHaveValue("4");
    // Changer de niveau suit la tranche du nouveau niveau (vide ici), tant qu'elle n'est pas saisie.
    await form.getByLabel("Niveau", { exact: true }).selectOption({ label: "Mini tennis" });
    await expect(minAge).toHaveValue("");
    await expect(maxAge).toHaveValue("");
    await form.getByLabel("Niveau", { exact: true }).selectOption({ label: "Baby tennis" });
    await expect(maxAge).toHaveValue("4");
    // Resserrée à la main : un changement de niveau ne l'écrase plus.
    await maxAge.fill("3");
    await form.getByLabel("Niveau", { exact: true }).selectOption({ label: "Mini tennis" });
    await expect(minAge).toHaveValue("3");
    await expect(maxAge).toHaveValue("3");
    await form.getByLabel("Niveau", { exact: true }).selectOption({ label: "Baby tennis" });
    await form.getByRole("button", { name: "Créer le groupe" }).click();
    await expect(form).toBeHidden();

    const table = page.getByRole("table", { name: "Groupes" });
    await expect(table.getByRole("row", { name: /Baby mercredi/ })).toContainText("3–3 ans");
    // Le groupe existant garde son absence de tranche.
    await expect(table.getByRole("row", { name: /Baby existant/ })).toContainText("Tous âges");
  });

  test("la fiche élève affiche la tranche, propose le niveau d'après l'âge et avertit hors tranche", async ({
    page,
  }) => {
    await createSeason(page);
    await setLevelRange(page, "Baby tennis", "3", "4");
    await setLevelRange(page, "Mini tennis", "5", "6");
    await setLevelRange(page, "Initiation", "6", "10");

    const dialog = await newStudent(page);
    const level = dialog.getByLabel("Niveau", { exact: true });
    await expect(level.locator("option")).toHaveText([
      "— Aucun —",
      "Baby tennis · 3–4 ans",
      "Mini tennis · 5–6 ans",
      "Initiation · 6–10 ans",
      "Perfectionnement",
      "Entraînement",
    ]);

    // 4 ans au 01/09/2026 : seul Baby tennis convient, il est proposé.
    const birthDate = dialog.getByLabel("Date de naissance", { exact: true });
    await birthDate.fill("2022-03-15");
    await expect(level.locator("option:checked")).toHaveText("Baby tennis · 3–4 ans");
    // 6 ans : Mini tennis et Initiation conviennent, rien n'est proposé.
    await birthDate.fill("2020-03-15");
    await expect(level).toHaveValue("");

    // 11 ans, mis en Baby tennis : avertissement non bloquant.
    await birthDate.fill("2015-03-15");
    await level.selectOption({ label: "Baby tennis · 3–4 ans" });
    const messages = dialog.getByRole("list", { name: "Messages" });
    await expect(messages).toContainText("Léa aura 11 ans, Baby tennis est pour les 3–4 ans");
    // Niveau choisi : la date ne le change plus.
    await birthDate.fill("2022-03-15");
    await expect(level.locator("option:checked")).toHaveText("Baby tennis · 3–4 ans");
    await expect(messages).not.toContainText("Baby tennis est pour");
    await birthDate.fill("2015-03-15");
    await expect(messages).toContainText("Léa aura 11 ans, Baby tennis est pour les 3–4 ans");

    // L'enregistrement reste possible.
    await dialog.getByRole("button", { name: "Créer l'élève" }).click();
    await expect(dialog).toBeHidden();
    const row = page.getByRole("row", { name: /Martin Léa/ });
    await expect(row).toContainText("Baby tennis");
  });

  test("un groupe coché l'emporte sur l'âge pour le niveau proposé", async ({ page }) => {
    await createSeason(page);
    await seedPlanning(page, {
      courts: [],
      instructors: [],
      groups: [{ name: "Mini mercredi", level: "Mini tennis", students: [] }],
      lessons: [],
      levelRanges: { "Baby tennis": { minAge: 3, maxAge: 4 } },
    });
    const dialog = await newStudent(page);
    const level = dialog.getByLabel("Niveau", { exact: true });
    await dialog.getByRole("checkbox", { name: /Mini mercredi/ }).check();
    await expect(level.locator("option:checked")).toHaveText("Mini tennis");
    // 4 ans : l'âge désignerait Baby tennis, mais le groupe coché reste prioritaire.
    await dialog.getByLabel("Date de naissance", { exact: true }).fill("2022-03-15");
    await expect(level.locator("option:checked")).toHaveText("Mini tennis");
    // Groupe décoché : l'âge reprend la main.
    await dialog.getByRole("checkbox", { name: /Mini mercredi/ }).uncheck();
    await expect(level.locator("option:checked")).toHaveText("Baby tennis · 3–4 ans");
  });

  test("un groupe existant sans tranche la reçoit au changement de niveau ; avec une tranche, il la garde", async ({
    page,
  }) => {
    await createSeason(page);
    await seedPlanning(page, {
      courts: [],
      instructors: [],
      groups: [
        { name: "Sans tranche", level: "Initiation", students: [] },
        { name: "Resserré", level: "Initiation", minAge: 6, maxAge: 7, students: [] },
      ],
      lessons: [],
      levelRanges: { "Baby tennis": { minAge: 3, maxAge: 4 } },
    });

    /** Ouvre la page du groupe et choisit Baby tennis dans sa fiche. */
    const chooseBaby = async (name: string) => {
      await visit(page, "/#/referentiels/groupes");
      await page.getByRole("link", { name, exact: true }).click();
      const form = page.getByRole("form", { name: "Fiche groupe" });
      await form.getByLabel("Niveau", { exact: true }).selectOption({ label: "Baby tennis" });
      return form;
    };

    let form = await chooseBaby("Sans tranche");
    await expect(form.getByLabel("Âge minimum", { exact: true })).toHaveValue("3");
    await expect(form.getByLabel("Âge maximum", { exact: true })).toHaveValue("4");
    await form.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByTestId("toast")).toContainText("Modifications enregistrées.");

    form = await chooseBaby("Resserré");
    await expect(form.getByLabel("Âge minimum", { exact: true })).toHaveValue("6");
    await expect(form.getByLabel("Âge maximum", { exact: true })).toHaveValue("7");
    await form.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByTestId("toast")).toContainText("Modifications enregistrées.");

    await visit(page, "/#/referentiels/groupes");
    const table = page.getByRole("table", { name: "Groupes" });
    await expect(table.getByRole("row", { name: /Sans tranche/ })).toContainText("3–4 ans");
    await expect(table.getByRole("row", { name: /Resserré/ })).toContainText("6–7 ans");
  });

  test("saisie en série : le niveau proposé d'après l'âge ne passe pas à la fiche suivante", async ({
    page,
  }) => {
    await createSeason(page);
    await setLevelRange(page, "Baby tennis", "3", "4");
    const dialog = await newStudent(page);
    const level = dialog.getByLabel("Niveau", { exact: true });
    await dialog.getByLabel("Date de naissance", { exact: true }).fill("2022-03-15");
    await expect(level.locator("option:checked")).toHaveText("Baby tennis · 3–4 ans");
    await dialog.getByRole("button", { name: "Enregistrer et ajouter un autre" }).click();
    await expect(dialog.getByLabel("Prénom", { exact: true })).toHaveValue("");
    await expect(dialog.getByLabel("Date de naissance", { exact: true })).toHaveValue("");
    // Fiche suivante sans date : rien n'est proposé ; sa propre date propose son niveau.
    await expect(level).toHaveValue("");
    await dialog.getByLabel("Date de naissance", { exact: true }).fill("2022-05-01");
    await expect(level.locator("option:checked")).toHaveText("Baby tennis · 3–4 ans");

    // Niveau choisi à la main : il passe, lui, à la fiche suivante.
    await dialog.getByLabel("Prénom", { exact: true }).fill("Tom");
    await dialog.getByLabel("Nom", { exact: true }).fill("Petit");
    await dialog.getByLabel("Téléphone", { exact: true }).fill("0611223355");
    await level.selectOption({ label: "Mini tennis" });
    await dialog.getByRole("button", { name: "Enregistrer et ajouter un autre" }).click();
    await expect(dialog.getByLabel("Prénom", { exact: true })).toHaveValue("");
    await expect(level.locator("option:checked")).toHaveText("Mini tennis");
  });

  test("« Reprendre ses coordonnées » : la date reprise propose le niveau d'après l'âge", async ({
    page,
  }) => {
    await createSeason(page);
    // Élève de la saison passée, sans niveau, né en 2022 : 5 ans au 01/09/2027.
    await seedPlanning(page, {
      courts: [],
      instructors: [],
      groups: [],
      studentsWithoutGroup: ["Léa"],
      studentDetails: { Léa: { birthDate: "2022-03-15" } },
      lessons: [],
      levelRanges: { "Baby tennis": { minAge: 3, maxAge: 5 } },
    });
    await visit(page, "/#/referentiels/saison");
    await page.getByRole("button", { name: "Nouvelle saison" }).click();
    const season = page.getByRole("dialog", { name: "Nouvelle saison" });
    await season.getByLabel("Saison vierge", { exact: true }).check();
    await season.getByLabel("Nom", { exact: true }).fill("2027-2028");
    await season.getByLabel("Date de début", { exact: true }).fill("2027-09-01");
    await season.getByLabel("Date de fin", { exact: true }).fill("2028-06-30");
    await season.getByRole("button", { name: "Créer la saison" }).click();
    await expect(season).toBeHidden();

    await visit(page, "/#/referentiels/eleves");
    await page.getByRole("button", { name: "Nouvel élève" }).click();
    const dialog = page.getByRole("dialog", { name: "Nouvel élève" });
    await dialog.getByLabel("Nom", { exact: true }).fill("Test");
    await dialog.getByLabel("Prénom", { exact: true }).fill("Léa");
    const level = dialog.getByLabel("Niveau", { exact: true });
    await expect(level).toHaveValue("");
    const messages = dialog.getByRole("list", { name: "Messages" });
    await messages.getByRole("button", { name: "Reprendre ses coordonnées" }).click();
    await expect(dialog.getByLabel("Date de naissance", { exact: true })).toHaveValue("2022-03-15");
    await expect(level.locator("option:checked")).toHaveText("Baby tennis · 3–5 ans");
  });
});
