---
name: release
description: Publier une version de Kairos — numéro, notes, tag, installateurs, release GitHub, README et site de téléchargement.
disable-model-invocation: true
---

Ship the unreleased work of `main` as a published Kairos version. Write in French; the user and the club read everything this produces. `.github/workflows/release.yml` and `site.yml` are the source of truth for the automated part: read their header comments before step 3.

A version ships exactly two installers: `Kairos_X.Y.Z_aarch64.dmg` (macOS Apple Silicon) and `Kairos_X.Y.Z_x64-setup.exe` (Windows). Every command below runs from an up-to-date `origin/main` (`git fetch origin` first: the local `main` lags).

## Steps

1. **Pick the number.** Read `## [Non publié]` in `docs/CHANGELOG.md`. SemVer: any `### Ajouté` or `### Modifié` → minor, `### Corrigé` only → patch. The section must read as notes for the club (CLAUDE.md rule: no lots, paths or migration numbers); fix it first otherwise. An argument naming the version wins. Done when the number and the notes are settled.
2. **Bump on `main`.** On a branch cut from `origin/main`, set the version in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and the `planning-club` entry of `src-tauri/Cargo.lock`. In the changelog, insert `## [X.Y.Z] - <today>` under `## [Non publié]`, which stays as an empty heading. Commit `chore: Version X.Y.Z` (the pre-commit hook runs lint, types and Vitest, including the version alignment test) and push it straight to `main` (`git push origin HEAD:main`), as every previous version did. Done when `origin/main` carries the commit.
3. **Tag.** `git tag -a vX.Y.Z -m "Kairos X.Y.Z"` on that commit, then push the tag. `release.yml` checks the tag against the version and the changelog section, opens a **draft** release with the section as notes, and builds both installers into it. Watch the run with `gh run watch --exit-status`. Done when the run ends.
4. **Complete the draft.** The draft holds exactly the two installers, nothing else (`gh release view vX.Y.Z --json assets`). A missing `.dmg` with the annotation “not acquired by Runner” is GitHub's macOS capacity, not a code failure: rerun that job alone (`gh run rerun <run> --job <job id>`). If it fails the same way again, ask the user before building on this Mac, then follow [Local macOS build](#local-macos-build). If the changelog changed after the tag, refresh the draft notes (`gh release edit --notes-file`): the section, then the `### Installation` block the workflow appends. Done when both installers are attached and the notes match the changelog.
5. **Publish.** `gh release edit vX.Y.Z --draft=false --latest`. This fires two runs: the `readme` job of `release.yml` commits the download links to `main`; it fails when the README cites a file the release lacks. `site.yml` builds the download page, but its deploy job is refused (“not allowed to deploy to github-pages due to environment protection rules”: the environment accepts `main` only, the run starts from the tag). Redeploy from `main`: `gh workflow run site.yml --ref main`, and watch it.
6. **Verify.** Done when all three hold:
   - `origin/main:README.md` links to the two vX.Y.Z installers;
   - https://florian-piault.github.io/lamorlaye-planning-club/ offers vX.Y.Z as the latest version, with its notes;
   - the release page lists exactly the two installers.

Report the release link, the site link, and any installer not built by GitHub.

## Local macOS build

The fallback for step 4, on an Apple Silicon Mac with the `aarch64-apple-darwin` Rust target:

```sh
git worktree add --detach <scratchpad>/vX.Y.Z vX.Y.Z
cd <scratchpad>/vX.Y.Z
pnpm install --frozen-lockfile
pnpm tauri build --target aarch64-apple-darwin --bundles dmg
```

The Rust build takes several minutes: run it in the background. The `.dmg` lands in `src-tauri/target/aarch64-apple-darwin/release/bundle/dmg/`. Before uploading it, `hdiutil verify` must report a valid checksum and its size must sit close to the previous version's `.dmg`. Then `gh release upload vX.Y.Z <dmg>`, and remove the worktree (`git worktree remove --force`).
