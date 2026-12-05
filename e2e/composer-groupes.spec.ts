import { expect, type Locator, type Page, test } from "@playwright/test";
import {
  ADULTS,
  composeDialog,
  MINI,
  moveStudent,
  openComposeDialog,
  openCompositionClub,
  proposedGroup,
  withoutGroupBanner,
} from "./support/composition";
import { readLessons } from "./support/planning";
import { visit } from "./support/screens";

/**
 * « Composer les groupes » (lot L36, docs/SPECS.md §8) : l'encart de l'onglet
 * Groupes, la fenêtre de revue (cartes, « Déplacer vers… », non-placés),
 * la création en une fois et l'enchaînement sur « Placer les cours ».
 * Données : `compositionClub` (9 élèves sans groupe, voir son commentaire).
 */

const size = (card: Locator) => card.getByTestId("group-size");
const createButton = (dialog: Locator) => dialog.getByRole("button", { name: /^Créer \d+ groupe/ });
const unplacedItems = (dialog: Locator) =>
  dialog.getByRole("list", { name: "Élèves non placés" }).getByRole("listitem");

function groupRow(page: Page, name: string): Locator {
  return page
    .getByRole("table", { name: "Groupes" })
    .locator("tbody tr")
    .filter({ has: page.getByRole("link", { name, exact: true }) });
}

test.describe("composer les groupes", () => {
  test("l'encart compte les élèves sans groupe ; la fenêtre propose les groupes et un non placé avec sa raison", async ({
    page,
  }) => {
    await openCompositionClub(page);
    // Hugo, dans « Galaxie », n'est pas compté.
    await expect(withoutGroupBanner(page)).toContainText("9 élèves sans groupe");

    const dialog = await openComposeDialog(page);
    await expect(dialog).toHaveAccessibleDescription(
      "2 groupes proposés pour 8 élèves sans groupe · 1 non placé",
    );
    const cards = dialog.getByTestId("proposed-group");
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0).getByLabel("Nom du groupe", { exact: true })).toHaveValue(MINI);
    await expect(cards.nth(1).getByLabel("Nom du groupe", { exact: true })).toHaveValue(ADULTS);

    const mini = proposedGroup(dialog, MINI);
    await expect(mini.getByRole("checkbox", { name: `Créer ${MINI}` })).toBeChecked();
    await expect(mini).toContainText(
      "Mini tennis · 6–9 ans · 1h · créneau commun mercredi 14:00–15:00",
    );
    await expect(size(mini)).toHaveText("4 / 4");
    await expect(
      mini.getByRole("list", { name: `Élèves de ${MINI}` }).getByRole("listitem"),
    ).toHaveText([/^Léa Test8 ans/, /^Noé Test8 ans/, /^Tom Test8 ans/, /^Zoé Test8 ans/]);

    const adults = proposedGroup(dialog, ADULTS);
    await expect(adults).toContainText(
      "Initiation · Tous âges · 1h30 · créneau commun mardi 19:00–20:30",
    );
    await expect(size(adults)).toHaveText("4 / 4");
    const adultMembers = adults
      .getByRole("list", { name: `Élèves de ${ADULTS}` })
      .getByRole("listitem");
    await expect(adultMembers).toHaveText([
      /^Anne Test36 ans/,
      /^Éric Test36 ansdisponibilités non renseignées/,
      /^Paul Test36 ans/,
      /^Rémi Test36 ans/,
    ]);

    await expect(dialog.getByRole("heading", { name: "Élèves non placés (1)" })).toBeVisible();
    await expect(unplacedItems(dialog)).toHaveText([
      /^Inès Test8 ansdisponibilités non renseignéesNiveau non renseigné/,
    ]);
    await expect(createButton(dialog)).toHaveText("Créer 2 groupes");
  });

  test("déplacer, décocher, Échap après une retouche ; « Créer 2 groupes » ajoute les groupes et « Placer les cours » ouvre le placement", async ({
    page,
  }) => {
    await openCompositionClub(page);
    const dialog = await openComposeDialog(page);
    const mini = proposedGroup(dialog, MINI);
    const adults = proposedGroup(dialog, ADULTS);

    // Léa passe des Mini tennis aux adultes : les deux nombres d'élèves suivent.
    await moveStudent(mini, "Léa Test", `${ADULTS} (4 / 4)`);
    await expect(size(mini)).toHaveText("Incomplet : 3 / 4");
    await expect(size(adults)).toHaveText("5 / 4 · trop plein");
    // Le focus suit l'élève dans sa nouvelle carte.
    await expect(adults.getByLabel("Déplacer Léa Test vers…", { exact: true })).toBeFocused();

    // Échap après une retouche demande confirmation ; « Continuer la saisie » garde tout.
    await page.keyboard.press("Escape");
    const discard = page.getByRole("dialog", { name: "Abandonner les modifications ?" });
    await expect(discard).toBeVisible();
    await discard.getByRole("button", { name: "Continuer la saisie" }).click();
    await expect(discard).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(size(adults)).toHaveText("5 / 4 · trop plein");

    // Décocher un groupe : « Créer 2 groupes » devient « Créer 1 groupe ».
    await expect(createButton(dialog)).toHaveText("Créer 2 groupes");
    await adults.getByRole("checkbox", { name: `Créer ${ADULTS}` }).uncheck();
    await expect(createButton(dialog)).toHaveText("Créer 1 groupe");
    await expect(dialog).toHaveAccessibleDescription(
      "1 groupe proposé pour 3 élèves sans groupe · 5 élèves non retenus · 1 non placé",
    );
    // Tout décoché : « Créer 0 groupe », grisé.
    await mini.getByRole("checkbox", { name: `Créer ${MINI}` }).uncheck();
    await expect(createButton(dialog)).toHaveText("Créer 0 groupe");
    await expect(createButton(dialog)).toBeDisabled();
    await mini.getByRole("checkbox", { name: `Créer ${MINI}` }).check();
    await expect(createButton(dialog)).toBeEnabled();
    await adults.getByRole("checkbox", { name: `Créer ${ADULTS}` }).check();
    await expect(createButton(dialog)).toHaveText("Créer 2 groupes");

    // Léa revient ; Inès, non placée, rejoint les Mini tennis ; le groupe est renommé.
    await moveStudent(adults, "Léa Test", `${MINI} (3 / 4)`);
    await expect(size(mini)).toHaveText("4 / 4");
    await moveStudent(
      dialog.getByRole("list", { name: "Élèves non placés" }),
      "Inès Test",
      `${MINI} (4 / 4)`,
    );
    await expect(size(mini)).toHaveText("5 / 4 · trop plein");
    await expect(dialog.getByRole("list", { name: "Élèves non placés" })).toHaveCount(0);
    // Le focus a suivi Inès avant qu'on ne renomme le groupe.
    await expect(mini.getByLabel("Déplacer Inès Test vers…", { exact: true })).toBeFocused();
    const miniName = mini.getByLabel("Nom du groupe", { exact: true });
    await miniName.fill("Mini mercredi");
    await expect(
      dialog
        .getByRole("group", { name: "Mini mercredi", exact: true })
        .getByLabel("Nom du groupe", { exact: true }),
    ).toHaveValue("Mini mercredi");
    await expect(dialog).toHaveAccessibleDescription(
      "2 groupes proposés pour 9 élèves sans groupe",
    );

    await createButton(dialog).click();
    await expect(dialog).toBeHidden();
    const toast = page.getByTestId("toast");
    await expect(toast).toContainText("2 groupes créés");

    // Les groupes sont dans la liste, sans cours, avec la tranche de leur niveau et leur maximum.
    await expect(groupRow(page, "Mini mercredi").getByRole("cell")).toHaveText([
      "Mini mercrediAucun cours",
      "Mini tennis",
      "6–9 ans",
      "5 / 4",
      "Actif",
      "",
    ]);
    await expect(groupRow(page, ADULTS).getByRole("cell")).toHaveText([
      `${ADULTS}Aucun cours`,
      "Initiation",
      "Tous âges",
      "4 / 4",
      "Actif",
      "",
    ]);
    // Plus aucun élève sans groupe : l'encart disparaît.
    await expect(withoutGroupBanner(page)).toHaveCount(0);
    // Le bouton qui avait ouvert la fenêtre a disparu avec l'encart : le focus passe à « Nouveau groupe ».
    await expect(page.getByRole("button", { name: "Nouveau groupe" })).toBeFocused();

    // « Placer les cours » ouvre « Proposer pour les groupes sans cours » sur le planning.
    await toast.getByRole("button", { name: "Placer les cours" }).click();
    const proposals = page.getByRole("dialog", { name: "Proposer pour les groupes sans cours" });
    await expect(proposals).toBeVisible();
    await proposals.getByRole("button", { name: "Accepter : Mini mercredi" }).click();
    await proposals.getByRole("button", { name: `Accepter : ${ADULTS}` }).click();
    await expect
      .poll(async () => (await readLessons(page)).map((l) => [l.group, l.weekday]))
      .toEqual([
        [ADULTS, 2],
        ["Mini mercredi", 3],
      ]);
  });

  test("« Annuler » sans retouche ferme aussitôt ; un nom vide puis un échec d'écriture restent dans la fenêtre, sans rien créer", async ({
    page,
  }) => {
    await openCompositionClub(page);
    let dialog = await openComposeDialog(page);
    await dialog.getByRole("button", { name: "Annuler" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("dialog", { name: "Abandonner les modifications ?" })).toHaveCount(
      0,
    );

    dialog = await openComposeDialog(page);
    const messages = dialog.getByRole("list", { name: "Messages" });
    // Carte désignée par sa place : son nom accessible suit la saisie.
    const name = dialog
      .getByTestId("proposed-group")
      .first()
      .getByLabel("Nom du groupe", { exact: true });
    await name.fill("");
    await createButton(dialog).click();
    await expect(messages).toHaveText("Le nom du groupe est obligatoire.");
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toBeFocused();
    await expect(dialog).toBeVisible();

    // Deux groupes au même nom : refusé aussi.
    await name.fill(ADULTS);
    await expect(messages).toHaveText(
      `Deux groupes portent le nom « ${ADULTS} » : renommez l'un d'eux.`,
    );
    // Nom d'un groupe de la saison : refusé aussi.
    await name.fill("galaxie");
    await expect(messages).toHaveText(
      "Un groupe de la saison s'appelle déjà « galaxie » : renommez celui-ci.",
    );
    await name.fill("Mini mercredi");
    await expect(messages).toHaveText("");

    // La saison est archivée à l'insu de l'écran : l'écriture est refusée.
    await page.evaluate(async (path) => {
      const tools = await import(/* @vite-ignore */ path);
      await tools.archiveActiveSeason();
    }, "/src/test/e2e.ts");
    await createButton(dialog).click();
    await expect(messages).toContainText("Les groupes n'ont pas été créés");
    await expect(dialog).toBeVisible();
    await expect(name).toHaveValue("Mini mercredi");
    await expect(dialog.getByTestId("proposed-group")).toHaveCount(2);

    // Rien n'a été écrit : la liste relue n'a que « Galaxie », et 9 élèves restent sans groupe.
    await page.keyboard.press("Escape");
    await page
      .getByRole("dialog", { name: "Abandonner les modifications ?" })
      .getByRole("button", { name: "Abandonner" })
      .click();
    await expect(composeDialog(page)).toBeHidden();
    await visit(page, "/#/referentiels/eleves");
    await expect(page.getByRole("table", { name: "Élèves" })).toBeVisible();
    await visit(page, "/#/referentiels/groupes");
    await expect(page.getByRole("table", { name: "Groupes" }).locator("tbody tr")).toHaveCount(1);
    await expect(groupRow(page, "Galaxie")).toBeVisible();
    await expect(withoutGroupBanner(page)).toContainText("9 élèves sans groupe");
  });

  test("au clavier, choisir dans « Déplacer vers… » ne déplace rien ; « Déplacer » applique le choix", async ({
    page,
  }) => {
    await openCompositionClub(page);
    const dialog = await openComposeDialog(page);
    const mini = proposedGroup(dialog, MINI);
    const list = mini.getByLabel("Déplacer Léa Test vers…", { exact: true });
    // Tab, ou ⌥ Tab sous WebKit (macOS), où Tab seul ne s'arrête que sur les champs.
    const tab = page.context().browser()?.browserType().name() === "webkit" ? "Alt+Tab" : "Tab";

    // Une lettre dans la liste fermée change le choix, sans déplacer Léa.
    await list.focus();
    await page.keyboard.press("n");
    await expect(list).toHaveValue("non-place");
    await expect(size(mini)).toHaveText("4 / 4");
    await expect(dialog.getByRole("heading", { name: "Élèves non placés (1)" })).toBeVisible();
    await expect(list).toBeFocused();

    // Tab mène à « Déplacer », Entrée applique : Léa rejoint les non-placés, le focus la suit.
    await page.keyboard.press(tab);
    const apply = mini.getByRole("button", { name: "Déplacer Léa Test", exact: true });
    await expect(apply).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(size(mini)).toHaveText("Incomplet : 3 / 4");
    const unplaced = dialog.getByRole("list", { name: "Élèves non placés" });
    await expect(unplacedItems(dialog)).toHaveText([
      /^Inès Test/,
      /^Léa Test8 ansRetiré à la main/,
    ]);
    await expect(unplaced.getByLabel("Déplacer Léa Test vers…", { exact: true })).toBeFocused();
    await expect(unplaced.getByLabel("Déplacer Léa Test vers…", { exact: true })).toHaveValue("");
  });

  test("l'encart est absent dans une saison terminée", async ({ page }) => {
    await openCompositionClub(page);
    await expect(withoutGroupBanner(page)).toBeVisible();
    await visit(page, "/#/referentiels/saison");
    await page.getByRole("button", { name: "Nouvelle saison" }).click();
    const create = page.getByRole("dialog", { name: "Nouvelle saison" });
    await create.getByRole("button", { name: "Dupliquer la saison" }).click();
    await expect(create).toBeHidden();

    // La saison dupliquée reprend les élèves sans groupe : l'encart y est.
    await visit(page, "/#/referentiels/groupes");
    await expect(withoutGroupBanner(page)).toContainText("9 élèves sans groupe");

    await page
      .getByLabel("Saison affichée", { exact: true })
      .selectOption({ label: "2026-2027 (terminée)" });
    await expect(page.getByTestId("read-only-banner")).toBeVisible();
    await expect(
      page.getByRole("table", { name: "Groupes" }).getByRole("link", { name: "Galaxie" }),
    ).toBeVisible();
    await expect(withoutGroupBanner(page)).toHaveCount(0);
  });
});
