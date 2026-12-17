---
name: release
description: Publier une version de Kairos — numéro, notes, fusion sur main, installateurs, release GitHub, README et site de téléchargement.
disable-model-invocation: true
---

Ship the unreleased work of `main` as a published Kairos version. Write in French; the user and the club read everything this produces. `.github/workflows/release.yml` and `site.yml` are the source of truth for the automated part: read their header comments before step 3.

A version ships exactly two installers: `Kairos_X.Y.Z_aarch64.dmg` (macOS Apple Silicon) and `Kairos_X.Y.Z_x64-setup.exe` (Windows). Every command below runs from an up-to-date `origin/main` (`git fetch origin` first: the local `main` lags).

Publishing is triggered by the version reaching `main`: on every push to `main`, `release.yml` publishes the release `v` + the version of `package.json` unless it already exists. Nobody pushes a tag or publishes a draft by hand.

## Steps

1. **Pick the number.** Read `## [Non publié]` in `docs/CHANGELOG.md`. SemVer: any `### Ajouté` or `### Modifié` → minor, `### Corrigé` only → patch. The section must read as notes for the club (CLAUDE.md rule: no lots, paths or migration numbers); fix it first otherwise, since the notes are published as they are on `main`. An argument naming the version wins. Done when the number and the notes are settled.
2. **Bump.** On a branch cut from `origin/main`, set the version in `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml` and the `planning-club` entry of `src-tauri/Cargo.lock`. In the changelog, insert `## [X.Y.Z] - <today>` under `## [Non publié]`, which stays as an empty heading. Commit `chore: Version X.Y.Z` (the pre-commit hook runs lint, types and Vitest, including the version alignment test). Done when the commit is on the branch.
3. **Merge on `main`.** This step publishes: ask the user before it. Push the branch, open a PR and merge it, or push straight to `main` (`git push origin HEAD:main`) if the user says so. The run of `release.yml` on that push checks the changelog section, verifies the code, opens a draft with the section as notes, builds both installers into it, publishes it (the tag lands on the merged commit), commits the download links to the README on `main`, and redeploys the download page from `main`. Watch it with `gh run watch <run> --exit-status`. Done when the run ends.
4. **Recover a failed build.** A build job with the annotation “not acquired by Runner” is GitHub's macOS capacity, not a code failure: `gh run rerun <run> --failed` reruns it, and publication, README and site follow on their own. If the macOS job fails the same way again, ask the user before building on this Mac, then follow [Local macOS build](#local-macos-build): once the draft holds both installers, `gh workflow run release.yml --ref main` publishes it without rebuilding. A code failure needs a fix merged on `main`, which starts a fresh run (the failed draft is replaced). Done when the run that publishes ends green.
5. **Verify.** Done when all three hold:
   - `origin/main:README.md` links to the two vX.Y.Z installers;
   - https://florian-piault.github.io/lamorlaye-planning-club/ offers vX.Y.Z as the latest version, with its notes;
   - the release page lists exactly the two installers.

Report the release link, the site link, and any installer not built by GitHub.

## Local macOS build

The fallback for step 4, on an Apple Silicon Mac with the `aarch64-apple-darwin` Rust target. The tag does not exist yet: build the merged version commit.

```sh
git worktree add --detach <scratchpad>/vX.Y.Z <version commit>
cd <scratchpad>/vX.Y.Z
pnpm install --frozen-lockfile
pnpm tauri build --target aarch64-apple-darwin --bundles dmg
```

The Rust build takes several minutes: run it in the background. The `.dmg` lands in `src-tauri/target/aarch64-apple-darwin/release/bundle/dmg/`. Before uploading it, `hdiutil verify` must report a valid checksum and its size must sit close to the previous version's `.dmg`. Then `gh release upload vX.Y.Z <dmg>` (the draft, found by its tag), and remove the worktree (`git worktree remove --force`).
