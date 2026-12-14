import { expect, type Locator, type Page } from "@playwright/test";
import type { SeedPlanning } from "../../src/test/e2e";

/**
 * Outils des scénarios du planning. Hors de Tauri, la base est une base sql.js
 * en mémoire : la saison est créée par l'interface, puis les référentiels et
 * les cours sont insérés directement par `src/test/e2e.ts`, chargé dans la
 * page par Vite (même module, donc même base que l'application).
 */

/** Club de démonstration : 2 courts, 3 moniteurs (Marc sans aucune plage), 4 groupes. */
export const demoClub: SeedPlanning = {
  courts: [
    { name: "Court 1", kind: "indoor" },
    { name: "Court 2", kind: "outdoor" },
  ],
  instructors: [
    {
      firstName: "Julie",
      lastName: "Martin",
      initials: "JM",
      color: "#1D4ED8",
      availability: [
        [1, "16:00", "21:00"],
        [3, "09:00", "13:00"],
        [6, "08:30", "13:00"],
      ],
    },
    {
      firstName: "Karim",
      lastName: "Benali",
      initials: "KB",
      color: "#C2410C",
      availability: [
        [1, "09:00", "12:00"],
        [1, "17:00", "21:30"],
        [2, "09:00", "12:00"],
        [3, "13:00", "19:00"],
      ],
    },
    { firstName: "Marc", lastName: "Leroy", initials: "ML", color: "#7E22CE", availability: [] },
  ],
  groups: [
    { name: "Galaxie vert", maxSize: 8, students: ["Léa", "Tom", "Zoé"] },
    { name: "Ados perfectionnement", maxSize: 6, students: ["Hugo", "Lina"] },
    { name: "Adultes débutants", maxSize: 2, students: ["Anne", "Paul", "Rémi"] },
    { name: "Mini-tennis", maxSize: 6, students: ["Tom"] },
  ],
  lessons: [
    {
      weekday: 1,
      startTime: "10:00",
      durationMinutes: 60,
      court: "Court 1",
      group: "Galaxie vert",
      instructor: "Karim",
    },
    {
      weekday: 3,
      startTime: "10:00",
      durationMinutes: 90,
      court: "Court 2",
      group: "Ados perfectionnement",
      instructor: "Julie",
    },
  ],
};

/**
 * Aujourd'hui des scénarios : mercredi 04/11/2026, semaine du 02/11, ouverte
 * (après les vacances de la Toussaint des clubs de test, du 17/10 au 01/11).
 * « Une semaine précise » s'ouvre sur la semaine du jour : sans date figée, un
 * scénario dépendrait du jour où il tourne.
 */
export const TODAY = new Date("2026-11-04T10:00:00+01:00");

/** Fige la date du jour de la page (`TODAY` par défaut), avant sa première visite. */
export async function fixToday(page: Page, date: Date = TODAY) {
  await page.clock.setFixedTime(date);
}

export async function createSeason(page: Page) {
  await page.goto("/#/referentiels");
  const form = page.getByRole("form", { name: "Saison" });
  await form.getByLabel("Nom", { exact: true }).fill("2026-2027");
  await form.getByLabel("Date de début", { exact: true }).fill("2026-09-01");
  await form.getByLabel("Date de fin", { exact: true }).fill("2027-06-30");
  await form.getByLabel("Dimanche", { exact: true }).uncheck();
  await form.getByRole("button", { name: "Créer la saison" }).click();
  await expect(page.getByText("Saison en cours", { exact: true })).toBeVisible();
}

/** Module d'outils de test, chargé dans la page (chemin servi par Vite). */
const E2E_MODULE = "/src/test/e2e.ts";

/** Crée la saison (lundi → samedi, 8h–22h), insère le club et ouvre le planning. */
export async function openPlanning(page: Page, spec: SeedPlanning = demoClub) {
  await createSeason(page);
  await seedPlanning(page, spec);
  await goToPlanning(page);
}

/** Insère les référentiels et les cours dans la saison active. */
export async function seedPlanning(page: Page, spec: SeedPlanning) {
  await page.evaluate(
    async ({ path, spec }) => {
      const tools = await import(/* @vite-ignore */ path);
      await tools.seedPlanning(spec);
    },
    { path: E2E_MODULE, spec },
  );
}

export async function goToPlanning(page: Page) {
  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: "Planning" })
    .click();
  await expect(page.getByTestId("planning-board")).toBeVisible();
}

export type StoredLesson = {
  group: string;
  instructor: string;
  court: string;
  weekday: number;
  startTime: string;
  durationMinutes: number;
};

/** Cours relus directement en base (saison active, ou saison nommée). */
export function readLessons(page: Page, seasonName?: string): Promise<StoredLesson[]> {
  return page.evaluate(
    async ({ path, seasonName }) => {
      const tools = await import(/* @vite-ignore */ path);
      return tools.readLessons(seasonName);
    },
    { path: E2E_MODULE, seasonName },
  );
}

export type StoredGroup = Awaited<
  ReturnType<typeof import("../../src/test/e2e").readGroups>
>[number];

/** Groupes de la saison active relus en base, avec leur niveau, leur tranche et leurs élèves. */
export function readGroups(page: Page): Promise<StoredGroup[]> {
  return page.evaluate(async (path) => {
    const tools = await import(/* @vite-ignore */ path);
    return tools.readGroups();
  }, E2E_MODULE);
}

/** Écritures directes dans une saison, hors interface : message de chaque refus (ou « ok »). */
export function tryWritingSeason(page: Page, seasonName: string): Promise<string[]> {
  return page.evaluate(
    async ({ path, seasonName }) => {
      const tools = await import(/* @vite-ignore */ path);
      return tools.tryWritingSeason(seasonName);
    },
    { path: E2E_MODULE, seasonName },
  );
}

/** Fait échouer en base toute suppression de saison (`fail = false` : rétablit). */
export async function failSeasonDeletions(page: Page, fail = true): Promise<void> {
  await page.evaluate(
    async ({ path, fail }) => {
      const tools = await import(/* @vite-ignore */ path);
      await tools.failSeasonDeletions(fail);
    },
    { path: E2E_MODULE, fail },
  );
}

export type StoredPlanning = Awaited<ReturnType<typeof import("../../src/test/e2e").readPlanning>>;

/** Cours (avec dates d'effet), exceptions et fermetures relus en base. */
export function readPlanning(page: Page): Promise<StoredPlanning> {
  return page.evaluate(async (path) => {
    const tools = await import(/* @vite-ignore */ path);
    return tools.readPlanning();
  }, E2E_MODULE);
}

export function lesson(page: Page, group: string): Locator {
  return page.getByTestId("lesson").filter({ hasText: group });
}

/** Barre d'outils du planning (une seule ligne, au-dessus de la barre de mode). */
export function toolbar(page: Page): Locator {
  return page.getByTestId("planning-toolbar");
}

/** Sélecteur « Planning habituel » / « Une semaine précise ». */
export function modes(page: Page): Locator {
  return page.getByRole("group", { name: "Mode d'affichage" });
}

/** Passe en semaine datée (« Une semaine précise »). */
export async function showDatedWeek(page: Page) {
  await modes(page).getByRole("button", { name: "Une semaine précise" }).click();
  await expect(page.getByTestId("mode-bar")).toHaveAttribute("data-mode", "dated");
}

/** Barre des jours, au-dessus de la grille. */
export function dayBar(page: Page): Locator {
  return page.getByTestId("day-bar");
}

/** Vue Jour sur le jour nommé (« Lundi »…), par sa pastille de la barre des jours. */
export async function showDay(page: Page, weekday: string) {
  await dayBar(page)
    .getByRole("button", { name: new RegExp(`^${weekday}, \\d+ cours$`) })
    .click();
  await expect(page.getByTestId("day-header")).toHaveCount(1);
}

/** Retour à la vue Semaine. */
export async function showWeek(page: Page) {
  await dayBar(page)
    .getByRole("group", { name: "Affichage de la grille" })
    .getByRole("button", { name: "Semaine" })
    .click();
}

/**
 * Ouvre le menu « Filtres » de la barre d'outils (s'il est fermé) et renvoie
 * son contenu : filtres par moniteur, court et groupe, « Effacer les filtres ».
 */
export async function openFilters(page: Page): Promise<Locator> {
  const button = toolbar(page).getByRole("button", { name: /^Filtres/ });
  if ((await button.getAttribute("aria-expanded")) !== "true") await button.click();
  const id = await button.getAttribute("aria-controls");
  const menu = page.locator(`[id="${id}"]`);
  await expect(menu).toBeVisible();
  return menu;
}

/** Replie ou affiche le panneau latéral (bouton de la barre des jours). */
export async function togglePanel(page: Page, action: "Replier" | "Afficher") {
  await dayBar(page)
    .getByRole("button", { name: `${action} le panneau` })
    .click();
}

/** Fiche du cours au survol (à la place de l'infobulle native). */
export function lessonCard(page: Page): Locator {
  return page.getByTestId("lesson-card");
}

/** Survole un cours et attend sa fiche. */
export async function hoverLesson(page: Page, target: Locator): Promise<Locator> {
  await target.scrollIntoViewIfNeeded();
  await target.hover();
  const card = lessonCard(page);
  await expect(card).toBeVisible();
  return card;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Coordonnées écran d'un créneau : jour (rang parmi les jours dessinés : 0 =
 * lundi en vue Semaine, toujours 0 en vue Jour), court (0 = premier), heure `HH:MM`.
 */
export async function slotPoint(
  page: Page,
  dayIndex: number,
  courtIndex: number,
  time: string,
): Promise<Point> {
  const board = page.getByTestId("planning-board");
  const box = await board.boundingBox();
  if (!box) throw new Error("grille introuvable");
  const { columnWidth, hourHeight, dayStart, courts } = await board.evaluate((el) => ({
    columnWidth: Number(el.dataset.columnWidth),
    hourHeight: Number(el.dataset.hourHeight),
    dayStart: Number(el.dataset.dayStart),
    courts: Number(el.dataset.courts),
  }));
  const [h = 0, m = 0] = time.split(":").map(Number);
  return {
    x: box.x + (dayIndex * courts + courtIndex + 0.5) * columnWidth,
    y: box.y + ((h * 60 + m - dayStart) * hourHeight) / 60,
  };
}

/** Décalage vertical du point de saisie : 15 min (12 px). */
export const GRAB_OFFSET = 12;

/** Point de saisie d'un cours : 15 min sous son bord supérieur (hors poignée). */
export async function grabPoint(locator: Locator): Promise<Point> {
  const box = await locator.boundingBox();
  if (!box) throw new Error("cours introuvable");
  // Le bloc commence 1 px sous l'heure de début ; 15 min = 12 px.
  return { x: box.x + box.width / 2, y: box.y + 11 };
}

/** Bord inférieur d'un cours (poignée de redimensionnement). */
export async function resizePoint(locator: Locator): Promise<Point> {
  const box = await locator.boundingBox();
  if (!box) throw new Error("cours introuvable");
  return { x: box.x + box.width / 2, y: box.y + box.height - 3 };
}

/** Glisser à la souris, avec franchissement du seuil de démarrage puis étapes intermédiaires. */
export async function dragMouse(
  page: Page,
  from: Point,
  to: Point,
  options: { drop?: boolean } = {},
) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x, from.y + 6, { steps: 2 });
  await page.mouse.move(to.x, to.y, { steps: 8 });
  if (options.drop !== false) await page.mouse.up();
}

/** Accueil « Avant de construire le planning » du guidage (L15). */
export function guidanceWelcome(page: Page): Locator {
  return page.getByRole("region", { name: "Avant de construire le planning" });
}

/** Astuce du mode d'emploi, en tête du panneau ; `data-context` dit la situation. */
export function planningTip(page: Page): Locator {
  return page.getByTestId("planning-tip");
}

/**
 * Crée un cours par « + Nouveau cours » : court, groupe et moniteur par leur
 * libellé dans les listes, ou le premier proposé ; jour et début facultatifs.
 */
export async function createLessonWithPanel(
  page: Page,
  choice: { court: string; group?: string; instructor?: string; day?: string; start?: string },
) {
  await page.getByRole("button", { name: "Nouveau cours" }).click();
  const form = page.getByRole("form", { name: /^Nouveau cours/ });
  if (choice.day)
    await form.getByLabel("Jour", { exact: false }).selectOption({ label: choice.day });
  await form.getByLabel("Court", { exact: true }).selectOption({ label: choice.court });
  if (choice.start) await form.getByLabel("Début", { exact: true }).selectOption(choice.start);
  // « Groupe », ou « Groupe (facultatif) » pour un cours ponctuel.
  await form
    .getByLabel(/^Groupe( \(facultatif\))?$/)
    .selectOption(choice.group ? { label: choice.group } : { index: 1 });
  await form
    .getByLabel("Moniteur", { exact: true })
    .selectOption(choice.instructor ? { label: choice.instructor } : { index: 1 });
  await form.getByRole("button", { name: /^Créer le cours/ }).click();
  await expect(form).toBeHidden();
}
