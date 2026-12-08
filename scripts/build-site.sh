#!/usr/bin/env bash
# Site de téléchargement (GitHub Pages) : copie site/ et l'icône dans un dossier,
# puis y pose releases.json, les releases publiées avec leurs notes en HTML.
# Usage : scripts/build-site.sh [dossier]   (défaut : _site ; nécessite gh, authentifié)
set -euo pipefail

out="${1:-_site}"
repo="${GITHUB_REPOSITORY:-Florian-Piault/lamorlaye-planning-club}"

rm -rf "${out}"
mkdir -p "${out}"
cp site/* "${out}/"
cp public/favicon.svg "${out}/favicon.svg"

gh api --paginate -H "Accept: application/vnd.github.html+json" \
  "repos/${repo}/releases?per_page=100" \
  | jq -s '[.[][] | select(.draft == false and .prerelease == false)
            | {tag_name, published_at, draft, prerelease, body_html,
               assets: [.assets[] | {name, size, browser_download_url}]}]' \
  > "${out}/releases.json"

echo "Site construit dans ${out} ($(jq length "${out}/releases.json") versions)."
