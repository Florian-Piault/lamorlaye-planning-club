import { expect, test } from "@playwright/test";
import type { SeedPlanning } from "../src/test/e2e";
import { createSeason, fixToday, seedPlanning } from "./support/planning";
import { visit } from "./support/screens";

/**
 * Restitution (lot L26, docs/SPECS.md §8) : la liste des groupes donne le
 * total, le décompte par niveau, un filtre « Niveau » et repère les groupes
 * sans cours ; la liste des élèves retrouve ceux qui ne sont dans aucun groupe.
 */
const lesson = (group: string, startTime: string) => ({
  weekday: 3,
  startTime,
  durationMinutes: 60,
  court: "Court 1",
  group,
  instructor: "Julie",
});

const club: SeedPlanning = {
  courts: [{ name: "Court 1", kind: "indoor" }],
  instructors: [
    {
      firstName: "Julie",
      lastName: "Martin",
      initials: "JM",
      color: "#1D4ED8",
      availability: [[3, "09:00", "20:00"]],
    },
  ],
  groups: [
    { name: "Mini A", level: "Mini tennis", students: ["Ana"] },
    { name: "Mini B", level: "Mini tennis", students: ["Ben"] },
    { name: "Mini C", level: "Mini tennis", students: ["Zélie"] },
    { name: "Initiation A", level: "Initiation", students: ["Ana"] },
    { name: "Initiation B", level: "Initiation", students: [] },
  ],
  studentsWithoutGroup: ["Zoé", "Max"],
  lessons: [
    lesson("Mini A", "09:00"),
    lesson("Mini B", "10:00"),
    lesson("Initiation A", "11:00"),
    lesson("Initiation B", "12:00"),
  ],
};

test.describe("restitution : compteurs et filtres", () => {
  test.beforeEach(async ({ page }) => {
    await fixToday(page);
    await createSeason(page);
    await seedPlanning(page, club);
  });

  test("la liste des groupes compte, décompte par niveau, filtre et repère les groupes sans cours", async ({
    page,
  }) => {
    await visit(page, "/#/referentiels/groupes");
    const table = page.getByRole("table", { name: "Groupes" });
    const names = table.locator("tbody tr").getByRole("link");
    await expect(names).toHaveText(["Initiation A", "Initiation B", "Mini A", "Mini B", "Mini C"]);
    await expect(page.getByTestId("group-count")).toHaveText("5 groupes");
    await expect(page.getByTestId("level-counts")).toHaveText("Mini tennis 3 · Initiation 2");

    // Effectif de chaque groupe (CA-4.1), sans maximum.
    await expect(table.locator("tbody tr").filter({ hasText: "Initiation A" })).toContainText(
      "1 élève",
    );
    await expect(table.locator("tbody tr").filter({ hasText: "Initiation B" })).toContainText(
      "0 élève",
    );

    // Un seul groupe sans cours, sur sa ligne.
    const noLesson = table.getByTestId("no-lesson");
    await expect(noLesson).toHaveCount(1);
    await expect(noLesson).toHaveText("Aucun cours");
    await expect(
      table.locator("tbody tr").filter({ has: page.getByTestId("no-lesson") }),
    ).toContainText("Mini C");

    const level = page.getByRole("combobox", { name: /^Niveau/ });
    await expect(level.locator("option")).toHaveText([
      "Tous les niveaux",
      "Baby tennis",
      "Mini tennis",
      "Initiation",
      "Perfectionnement",
      "Entraînement",
    ]);
    await level.selectOption({ label: "Mini tennis" });
    await expect(names).toHaveText(["Mini A", "Mini B", "Mini C"]);
    await expect(page.getByTestId("group-count")).toHaveText("3 sur 5");
    // Le décompte reste celui de la saison.
    await expect(page.getByTestId("level-counts")).toHaveText("Mini tennis 3 · Initiation 2");

    // Le filtre se combine avec la recherche.
    await page.getByLabel("Rechercher un groupe", { exact: true }).fill("B");
    await expect(names).toHaveText(["Mini B"]);
    await expect(page.getByTestId("group-count")).toHaveText("1 sur 5");

    await level.selectOption({ label: "Tous les niveaux" });
    await expect(names).toHaveText(["Initiation B", "Mini B"]);
    await expect(page.getByTestId("group-count")).toHaveText("2 sur 5");
  });

  test("« Sans groupe » ne montre que les élèves inscrits nulle part, et se combine avec la recherche", async ({
    page,
  }) => {
    await visit(page, "/#/referentiels/eleves");
    const names = page.getByRole("table", { name: "Élèves" }).locator("tbody tr td:first-child");
    await expect(names).toHaveText(["Test Ana", "Test Ben", "Test Max", "Test Zélie", "Test Zoé"]);

    const group = page.getByRole("combobox", { name: /^Groupe/ });
    await group.selectOption({ label: "Sans groupe" });
    await expect(names).toHaveText(["Test Max", "Test Zoé"]);
    await expect(page.getByTestId("student-count")).toHaveText("2 sur 5");

    // « Z » trouve aussi Zélie, qui a un groupe : le filtre l'écarte.
    await page.getByLabel("Rechercher un élève", { exact: true }).fill("Z");
    await expect(names).toHaveText(["Test Zoé"]);
    await expect(page.getByTestId("student-count")).toHaveText("1 sur 5");

    await group.selectOption({ label: "Tous les groupes" });
    await expect(names).toHaveText(["Test Zélie", "Test Zoé"]);
    await expect(page.getByTestId("student-count")).toHaveText("2 sur 5");
  });
});

test.describe("restitution : groupes archivés et filtre devenu vide", () => {
  test("le total et le décompte comptent les archivés ; le filtre revient à tous les niveaux quand son dernier groupe disparaît", async ({
    page,
  }) => {
    await fixToday(page);
    await createSeason(page);
    await seedPlanning(page, {
      courts: [],
      instructors: [],
      groups: [
        { name: "Mini A", level: "Mini tennis", students: [] },
        { name: "Mini Z", level: "Mini tennis", active: false, students: [] },
        { name: "Loisirs", students: [] },
      ],
      lessons: [],
    });
    await visit(page, "/#/referentiels/groupes");
    const table = page.getByRole("table", { name: "Groupes" });
    const names = table.locator("tbody tr").getByRole("link");
    await expect(names).toHaveText(["Loisirs", "Mini A", "Mini Z"]);
    // « Mini Z », archivé, compte dans le total et le décompte.
    await expect(page.getByTestId("group-count")).toHaveText("3 groupes");
    await expect(page.getByTestId("level-counts")).toHaveText("Mini tennis 2 · Sans niveau 1");

    const level = page.getByRole("combobox", { name: /^Niveau/ });
    await level.selectOption({ label: "Sans niveau" });
    await expect(names).toHaveText(["Loisirs"]);
    await expect(page.getByTestId("group-count")).toHaveText("1 sur 3");

    await page.getByRole("button", { name: "Supprimer Loisirs" }).click();
    const confirm = page.getByRole("dialog", { name: "Supprimer Loisirs ?" });
    await confirm.getByRole("button", { name: "Supprimer", exact: true }).click();
    await expect(confirm).toBeHidden();

    // Plus de groupe sans niveau : l'option disparaît et la liste entière revient.
    await expect(level.locator("option", { hasText: "Sans niveau" })).toHaveCount(0);
    await expect(level.locator("option:checked")).toHaveText("Tous les niveaux");
    await expect(names).toHaveText(["Mini A", "Mini Z"]);
    await expect(page.getByTestId("group-count")).toHaveText("2 groupes");
    await expect(page.getByTestId("level-counts")).toHaveText("Mini tennis 2");
  });
});
