import { fileURLToPath } from "node:url";
import { expect, type Locator, type Page, test } from "@playwright/test";
import { createSeason, demoClub, fixToday, seedPlanning } from "./support/planning";

/**
 * Catégorie et durée payée de l'élève (lot L23, docs/SPECS.md §3.5, §8, §9.1) :
 * deux listes facultatives dans la fiche, la catégorie proposée d'après la date
 * de naissance (âge au début de la saison, le 01/09/2026) ; colonnes et filtres
 * de la liste des élèves ; import des deux colonnes. Le champ Sexe est retiré
 * (lot L31) : plus de liste dans la fiche, et la colonne « Sexe » d'un fichier
 * importé n'est associée à aucun champ.
 */

const FIXTURE = fileURLToPath(new URL("./fixtures/eleves-categorie-duree.csv", import.meta.url));

test.beforeEach(async ({ page }) => {
  await fixToday(page);
});

function navigate(page: Page, name: string) {
  return page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name })
    .click();
}

async function openStudentsTab(page: Page) {
  await page
    .getByRole("navigation", { name: "Fiches du club" })
    .getByRole("link", { name: "Élèves" })
    .click();
  await expect(page.getByRole("table", { name: "Élèves" })).toBeVisible();
}

/** Les filtres de la liste des élèves (libellé englobant). */
function filter(page: Page, name: "Catégorie" | "Durée payée"): Locator {
  return page.getByRole("combobox", { name, exact: true });
}

/** Noms affichés dans la liste des élèves, dans l'ordre. */
function studentNames(page: Page): Locator {
  return page.getByRole("table", { name: "Élèves" }).locator("tbody tr td:first-child button");
}

test.describe("fiche élève : catégorie et durée payée", () => {
  test("propose « Enfant » pour un élève de 9 ans ; « Adulte » choisi est enregistré", async ({
    page,
  }) => {
    await createSeason(page);
    await openStudentsTab(page);
    await page.getByRole("button", { name: "Nouvel élève" }).click();
    const dialog = page.getByRole("dialog", { name: "Nouvel élève" });
    await dialog.getByLabel("Prénom", { exact: true }).fill("Léa");
    await dialog.getByLabel("Nom", { exact: true }).fill("Martin");
    await dialog.getByLabel("Téléphone", { exact: true }).fill("0611223344");
    const category = dialog.getByLabel("Catégorie", { exact: true });
    await expect(category).toHaveValue("");

    // 9 ans au 01/09/2026, début de la saison.
    await dialog.getByLabel("Date de naissance", { exact: true }).fill("2017-03-15");
    await expect(category).toHaveValue("child");
    await expect(category.locator("option:checked")).toHaveText("Enfant");

    // Corrigée à la main : la date ne la recalcule plus.
    await category.selectOption({ label: "Adulte" });
    await expect(category).toHaveValue("adult");
    await dialog.getByLabel("Date de naissance", { exact: true }).fill("2018-03-15");
    await expect(category).toHaveValue("adult");
    // Plus de liste « Sexe » (L31).
    await expect(dialog.getByLabel("Sexe", { exact: false })).toHaveCount(0);
    await expect(dialog.getByText("Sexe")).toHaveCount(0);
    await dialog.getByLabel("Durée payée", { exact: true }).selectOption({ label: "1h30" });
    await dialog.getByRole("button", { name: "Créer l'élève" }).click();
    await expect(dialog).toBeHidden();

    const row = page.getByRole("row", { name: /Martin Léa/ });
    await expect(row).toContainText("Adulte");
    await expect(row).toContainText("1h30");

    // Fiche rouverte : les deux valeurs enregistrées.
    await page.getByRole("button", { name: "Martin Léa", exact: true }).click();
    const edit = page.getByRole("dialog", { name: "Modifier l'élève" });
    await expect(edit.getByLabel("Catégorie", { exact: true })).toHaveValue("adult");
    await expect(edit.getByLabel("Durée payée", { exact: true })).toHaveValue("90");
    await expect(edit.getByLabel("Sexe", { exact: false })).toHaveCount(0);
  });

  test("propose la catégorie à l'ouverture d'une fiche qui n'en a pas, sans la compter comme une modification", async ({
    page,
  }) => {
    await createSeason(page);
    await openStudentsTab(page);
    await page.getByRole("button", { name: "Nouvel élève" }).click();
    const dialog = page.getByRole("dialog", { name: "Nouvel élève" });
    await dialog.getByLabel("Prénom", { exact: true }).fill("Tom");
    await dialog.getByLabel("Nom", { exact: true }).fill("Durand");
    await dialog.getByLabel("Téléphone", { exact: true }).fill("0611223344");
    await dialog.getByLabel("Date de naissance", { exact: true }).fill("1990-06-01");
    const category = dialog.getByLabel("Catégorie", { exact: true });
    await expect(category).toHaveValue("adult");
    // Laissée vide volontairement : c'est un choix, la date ne la propose plus.
    await category.selectOption({ label: "— Non renseignée —" });
    await expect(category).toHaveValue("");
    await dialog.getByLabel("Date de naissance", { exact: true }).fill("2017-03-15");
    await expect(category).toHaveValue("");
    await dialog.getByLabel("Date de naissance", { exact: true }).fill("1990-06-01");
    await expect(category).toHaveValue("");
    await dialog.getByRole("button", { name: "Créer l'élève" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("row", { name: /Durand Tom/ })).not.toContainText("Adulte");

    await page.getByRole("button", { name: "Durand Tom", exact: true }).click();
    const edit = page.getByRole("dialog", { name: "Modifier l'élève" });
    await expect(edit.getByLabel("Catégorie", { exact: true })).toHaveValue("adult");
    // Fermée sans « Abandonner les modifications ? » : la proposition n'est pas une saisie.
    await edit.getByRole("button", { name: "Annuler" }).click();
    await expect(edit).toBeHidden();
    await expect(page.getByRole("dialog", { name: "Abandonner les modifications ?" })).toHaveCount(
      0,
    );
  });

  test("importe les colonnes Catégorie et Durée, ignore la colonne Sexe, puis filtre « Adulte » + « 1h30 »", async ({
    page,
  }) => {
    await createSeason(page);
    await navigate(page, "Import/Export");
    await page.getByLabel("Fichier à importer", { exact: true }).setInputFiles(FIXTURE);

    // Correspondance proposée d'après les en-têtes ; la colonne « Sexe » (n° 3) n'est
    // associée à aucun champ, comme toute colonne non reconnue (L31).
    const mapping = page.getByRole("table", { name: "Associer les colonnes de votre fichier" });
    await expect(mapping.getByLabel("Sexe", { exact: false })).toHaveCount(0);
    await expect(mapping.getByLabel("Catégorie", { exact: true })).toHaveValue("4");
    const chosen = await mapping
      .getByRole("combobox")
      .evaluateAll((selects) => selects.map((select) => (select as HTMLSelectElement).value));
    expect(chosen).not.toContain("3");
    await expect(mapping.getByLabel("Durée payée", { exact: true })).toHaveValue("5");
    await page.getByRole("button", { name: "Afficher l'aperçu" }).click();

    // « 2h » : avertissement de ligne, valeur laissée vide, ligne importée. Aucun
    // avertissement sur le sexe, même pour la valeur inconnue « X » de Marc.
    const preview = page.getByRole("table", { name: "Aperçu de l'import" });
    await expect(preview).not.toContainText(/sexe/i);
    await expect(preview.getByRole("row", { name: /^6 Blanc/ })).toContainText(
      "Durée payée inconnue « 2h » : laissée vide.",
    );
    await page.getByRole("button", { name: "Importer 5 élèves" }).click();
    await expect(page.getByTestId("import-result")).toContainText("5 élèves créés");

    await page.getByRole("link", { name: "Voir les élèves" }).click();
    await expect(page.getByTestId("student-count")).toHaveText("5 élèves");
    const anne = page.getByRole("row", { name: /Martin Anne/ });
    await expect(anne).toContainText("Adulte");
    await expect(anne).toContainText("1h30");
    const leo = page.getByRole("row", { name: /Petit Léo/ });
    await expect(leo).toContainText("Enfant");
    await expect(leo).toContainText("1h30");
    const paul = page.getByRole("row", { name: /Durand Paul/ });
    await expect(paul).toContainText("1h");
    await expect(paul).not.toContainText("1h30");

    await filter(page, "Catégorie").selectOption({ label: "Adulte" });
    await expect(studentNames(page)).toHaveText([
      "Blanc Marc",
      "Durand Paul",
      "Martin Anne",
      "Roux Inès",
    ]);
    await filter(page, "Durée payée").selectOption({ label: "1h30" });
    await expect(studentNames(page)).toHaveText(["Martin Anne", "Roux Inès"]);
    await expect(page.getByTestId("student-count")).toHaveText("2 sur 5");

    // Durée non reconnue : la fiche de Marc reste sans durée.
    await filter(page, "Durée payée").selectOption({ label: "Non renseignée" });
    await expect(studentNames(page)).toHaveText(["Blanc Marc"]);

    // La fiche importée porte catégorie et durée, sans sexe.
    await filter(page, "Catégorie").selectOption({ label: "Toutes" });
    await filter(page, "Durée payée").selectOption({ label: "Toutes" });
    await page.getByRole("button", { name: "Roux Inès", exact: true }).click();
    const edit = page.getByRole("dialog", { name: "Modifier l'élève" });
    await expect(edit.getByLabel("Sexe", { exact: false })).toHaveCount(0);
    await expect(edit.getByLabel("Catégorie", { exact: true })).toHaveValue("adult");
    await expect(edit.getByLabel("Durée payée", { exact: true })).toHaveValue("90");
  });

  test("le club de démonstration, sans ces champs, n'affiche aucun nouvel avertissement", async ({
    page,
  }) => {
    await createSeason(page);
    await seedPlanning(page, demoClub);
    await openStudentsTab(page);
    await expect(page.getByTestId("student-count")).toHaveText("8 élèves");

    // Aucune valeur : tous les élèves sont « non renseignés ».
    await filter(page, "Catégorie").selectOption({ label: "Non renseignée" });
    await filter(page, "Durée payée").selectOption({ label: "Non renseignée" });
    await expect(page.getByTestId("student-count")).toHaveText("8 élèves");

    // Fiche ouverte : ni message, ni catégorie inventée sans date de naissance.
    await page.getByRole("button", { name: "Test Léa", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Modifier l'élève" });
    await expect(dialog.getByLabel("Catégorie", { exact: true })).toHaveValue("");
    await expect(dialog.getByLabel("Durée payée", { exact: true })).toHaveValue("");
    await expect(dialog.getByRole("list", { name: "Messages" }).getByRole("listitem")).toHaveCount(
      0,
    );
    // Rien n'a changé : la fenêtre se ferme sans demander d'abandonner.
    await dialog.getByRole("button", { name: "Annuler" }).click();
    await expect(dialog).toBeHidden();

    // Page d'un groupe à cours d'1h (L25) : ni alerte, ni badge « durée différente ».
    await page
      .getByRole("navigation", { name: "Fiches du club" })
      .getByRole("link", { name: "Groupes" })
      .click();
    await page.getByRole("link", { name: "Galaxie vert", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Galaxie vert", exact: true })).toBeVisible();
    await expect(page.getByTestId("group-size")).toHaveText("3 / 8");
    await expect(page.getByRole("list", { name: "Alertes" })).toBeEmpty();
    await page
      .getByLabel("Ajouter un élève (nom, prénom, téléphone)", { exact: true })
      .fill("test");
    const options = page.getByRole("listbox", { name: "Élèves trouvés" }).getByRole("option");
    await expect(options).toHaveCount(5);
    await expect(page.getByTestId("duration-badge")).toHaveCount(0);
    await expect(options.first()).toHaveAccessibleName("Test Anne");
  });
});
