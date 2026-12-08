// Page de téléchargement : bouton principal, tableau des versions et notes de version,
// à partir de releases.json (releases GitHub publiées, notes en HTML) posé au déploiement.

const SYSTEMS = ["macos", "windows", "linux"];
const SYSTEM_NAMES = { macos: "macOS", windows: "Windows", linux: "Linux" };

// Nom de fichier de Tauri → système, libellé court, ordre dans la cellule.
// Le premier fichier de chaque système est celui du bouton principal.
const KINDS = [
  { test: /_aarch64\.dmg$/, system: "macos", label: "Apple Silicon" },
  { test: /_x64\.dmg$/, system: "macos", label: "Intel" },
  { test: /-setup\.exe$/, system: "windows", label: "Installateur" },
  { test: /\.msi$/, system: "windows", label: "MSI (parc géré)" },
  { test: /\.AppImage$/, system: "linux", label: "AppImage" },
  { test: /\.deb$/, system: "linux", label: ".deb" },
];

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
}

function megabytes(size) {
  return `${(size / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} Mo`;
}

function longDate(iso) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function version(release) {
  return release.tag_name.replace(/^v/, "");
}

// Fichiers d'une release rangés par système, dans l'ordre de KINDS.
function filesBySystem(release) {
  const files = { macos: [], windows: [], linux: [] };
  for (const kind of KINDS) {
    for (const asset of release.assets) {
      if (kind.test.test(asset.name)) files[kind.system].push({ ...kind, asset });
    }
  }
  return files;
}

function detectSystem() {
  const platform = (navigator.userAgentData?.platform || navigator.platform || "").toLowerCase();
  const agent = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|android/.test(agent)) return null;
  if (platform.includes("mac") || agent.includes("mac os")) return "macos";
  if (platform.includes("win") || agent.includes("windows")) return "windows";
  if (platform.includes("linux") || agent.includes("linux")) return "linux";
  return null;
}

function renderButton(latest) {
  const button = document.getElementById("download");
  const detail = document.getElementById("download-detail");
  const system = detectSystem();
  const file = system && filesBySystem(latest)[system][0];
  if (!file) {
    button.textContent = `Télécharger Kairos ${version(latest)}`;
    button.href = "#versions";
    detail.textContent = "Choisissez votre système dans le tableau ci-dessous.";
    return;
  }
  button.textContent = `Télécharger pour ${SYSTEM_NAMES[system]}`;
  button.href = file.asset.browser_download_url;
  detail.textContent = `Version ${version(latest)} du ${longDate(latest.published_at)} · ${file.label} · ${megabytes(file.asset.size)}`;
}

function renderMatrix(releases) {
  const rows = releases.map((release, index) => {
    const files = filesBySystem(release);
    const head = el(
      "th",
      { scope: "row" },
      el("a", { class: "release", href: `#v${version(release)}` }, version(release)),
      el("span", { class: "date" }, longDate(release.published_at)),
    );
    if (index === 0) head.append(el("span", { class: "badge" }, "Dernière version"));
    const cells = SYSTEMS.map((system) => {
      const links = files[system].map(({ label, asset }) =>
        el(
          "li",
          {},
          el("a", { href: asset.browser_download_url, title: asset.name }, label),
          el("span", { class: "size" }, megabytes(asset.size)),
        ),
      );
      return el(
        "td",
        { "data-system": SYSTEM_NAMES[system] },
        links.length ? el("ul", { class: "files" }, ...links) : "—",
      );
    });
    return el("tr", index === 0 ? { class: "latest" } : {}, head, ...cells);
  });
  document.getElementById("matrix").replaceChildren(...rows);
}

// Notes de version : celles du CHANGELOG, sans le titre (repris ici) ni la section
// « Installation » de la release (renvoi à la notice, déjà en haut de page).
function cleanNotes(html) {
  const notes = el("div", { class: "notes" });
  notes.innerHTML = html;
  notes.querySelector("h2")?.remove();
  const install = [...notes.querySelectorAll("h3")].find(
    (h) => h.textContent.trim() === "Installation",
  );
  while (install?.nextSibling) install.nextSibling.remove();
  install?.remove();
  for (const link of notes.querySelectorAll("a")) link.rel = "noopener";
  return notes;
}

function renderChangelog(releases) {
  const entries = releases.map((release) => {
    const summary = el(
      "summary",
      {},
      el("span", { class: "version" }, `Kairos ${version(release)}`),
      el("span", { class: "date" }, longDate(release.published_at)),
    );
    return el(
      "details",
      { id: `v${version(release)}` },
      summary,
      cleanNotes(release.body_html || ""),
    );
  });
  document.getElementById("changelog").replaceChildren(...entries);
}

// Un lien vers une version (#v1.2.0) ouvre ses notes.
function openFromHash() {
  const target = location.hash && document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}

async function main() {
  const response = await fetch("releases.json", { cache: "no-cache" });
  if (!response.ok) return;
  const releases = (await response.json())
    .filter((release) => !release.draft && !release.prerelease)
    .sort((a, b) => b.published_at.localeCompare(a.published_at));
  if (releases.length === 0) return;
  renderButton(releases[0]);
  renderMatrix(releases);
  renderChangelog(releases);
  openFromHash();
  addEventListener("hashchange", openFromHash);
}

// Sans releases.json, la page garde ses liens vers GitHub.
main().catch(() => {});
