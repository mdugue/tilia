# Releasing the desktop app

The installers for macOS and Windows are built by GitHub Actions (`.github/workflows/release.yml`) and published as a release in the public repository `mdugue/urahn-releases`. That repository holds nothing but the releases, so the source stays where it is. The site (`apps/site`) links to `releases/latest/download/<file>` and therefore always offers the newest one.

## One-time setup

1. Create the public repository `mdugue/urahn-releases` with a README (a release needs a commit to hang its tag on).
2. Create a fine-grained personal access token that may access only that repository, with "Contents: read and write".
3. Store it in `mdugue/tilia` as the Actions secret `RELEASES_TOKEN`.

4. Create the key pair that signs updates (see "Updates") and store the private key as the Actions secret `TAURI_SIGNING_PRIVATE_KEY`, with `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if the key has a password.

5. For readable error reports (D-67): create an organization token in Sentry (organization `manuel-dugue`, Settings → Developer Settings → Organization Tokens) and store it as the Actions secret `SENTRY_AUTH_TOKEN`. The same token goes into the Vercel project `urahn-app` as the environment variable `SENTRY_AUTH_TOKEN` (sensitive, production only). Without it everything works, but reports name places in the shrunk bundle.

`TREE_UTILE_TOKEN` is needed as in the QA workflow.

## Publishing a version

Releases are prepared by [release-please](https://github.com/googleapis/release-please) and built by [tauri-action](https://github.com/tauri-apps/tauri-action); nobody sets a version number or pushes a tag by hand.

1. **Pull request titles say what kind of change they are** ([Conventional Commits](https://www.conventionalcommits.org/)): `feat: …` for something new a user can do, `fix: …` for something repaired, and `docs`, `refactor`, `test`, `build`, `ci`, `chore`, `style`, `perf`, `revert` for the rest. The check "Pull request title" (`.github/workflows/pr-title.yml`) holds this. A pull request is merged as one commit that carries its title (repository setting "Default to pull request title" for squash merging). The text after the colon ends up in the changelog: write it for someone who uses the app.
2. **The release pull request.** After every merge to `main` the workflow looks at what came in since the last version. Once a `feat` or `fix` is among it, it opens the pull request "chore(main): release <version>" and keeps it current: the next version (a `fix` raises the last number, a `feat` the middle one; before 1.0 a breaking change, `feat!: …`, raises the middle one too), that version in `package.json`, `apps/desktop/src-tauri/tauri.conf.json` and the line of `packages/core/src/gedcom/export/header.ts` between `x-release-please-start-version` and `x-release-please-end`, and the new section of `CHANGELOG.md`. The changelog may be reworded in that pull request before it is merged.
3. **Merging it is the release.** release-please tags the commit `v<version>`. The same run then creates a draft release in `mdugue/urahn-releases`, builds both installers, puts them into the draft as `Urahn_macOS_universal.dmg` and `Urahn_Windows_x64-setup.exe` together with the update package for the Mac (`Urahn_macOS_universal.app.tar.gz`) and `latest.json`, adds `SHA256SUMS.txt` and publishes the draft. Until that last step nothing is visible and no installed app is offered anything.

To release a version other than the one worked out, merge a commit whose message ends with the line `Release-As: 1.0.0`.

The version of the app is the one in `tauri.conf.json`; the app, the installers and the updater read it there. The crate in `Cargo.toml` and the workspace packages carry none of their own. A GEDCOM export names the version in its header (`HEAD.SOUR.VERS`); core cannot read `tauri.conf.json`, so that one line of `header.ts` is kept current by the release pull request as well.

The release pull request is opened with the token of the run, and GitHub starts no checks for pull requests opened that way. It only changes the version and the changelog; the QA workflow runs on `main` after the merge as always. Should checks ever be required on `main`, release-please needs a token of its own (`token:`), or its pull request can never be merged. In the repository settings (Actions, General) "Allow GitHub Actions to create and approve pull requests" must be on.

A release must not be marked as a pre-release: `releases/latest` skips those, and the links on the site would keep pointing at the one before. For the same reason a published release is an update for everyone at once: installed apps read `releases/latest/download/latest.json`.

To try a build without publishing, start the workflow by hand ("Run workflow"). The installers are then kept as artifacts of the run.

If the run of a release was lost after the tag was made (cancelled, or started anew as a whole, which makes release-please report nothing to release), start the workflow by hand with that tag: it builds the tag and publishes it. A run in which only one job failed is repaired with "Re-run failed jobs".

The notes of a release and of `latest.json` are the changelog as release-please writes it, without its links to commits and pull requests of this repository (the workflow takes them out, the repository will be private), and with a link to the version on the site.

## What's new, on the site

`urahn.app/neu/` (`/en/whats-new/`) shows every version of `CHANGELOG.md` and, above them, "Schon in der Web-App": what was merged into `main` after the last version. The web app is published with every merge, the desktop app only with a version, so that block is what the web app has ahead. The site is built anew on every push to `main` and reads it then (`apps/site/scripts/changes.ts`): the version from `.release-please-manifest.json`, the commits from the GitHub API between its tag and the commit being built, `feat`, `fix`, `perf` and `revert` as the changelog takes them (its sections come from `release-please-config.json`). If GitHub does not answer, the block is left out and the versions are still shown. For a private repository the Vercel project `urahn-site` needs `GITHUB_TOKEN`, a fine-grained token with "Contents: read" on this repository only.

The changelog is English. The German page takes each change from `apps/site/src/content/changes-de.ts`, by the number of its pull request, and shows it in English where that file has no line yet. Write the German line in the pull request itself, or at the latest in the release pull request, for everything it lists. The app links to the page under Settings > About Urahn.

## Signing

The beta is not signed with a certificate.

- **macOS**: the app carries an ad-hoc signature (`signingIdentity: "-"` in `tauri.macos.conf.json`), which Apple silicon requires to run a program at all. Gatekeeper still stops the first start; the site explains the way through System Settings.
- **Windows**: the installer is unsigned and SmartScreen warns once.

With an Apple Developer ID the workflow gets the secrets `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY` and, for notarization, `APPLE_API_ISSUER`, `APPLE_API_KEY` and `APPLE_API_KEY_PATH`; Tauri picks them up from the environment of the build step. The install notes on the site (`apps/site/src/content/*.ts`) are then shortened.

## Updates

An installed app looks for a newer version a few seconds after it started and when "Nach Updates suchen …" is chosen (app menu on the Mac, Help on Windows): `apps/desktop/src/native/update.ts`. It reads `latest.json` from the newest release, and if the version there is higher than its own, it asks; agreed to, it loads the package, checks its signature, asks about unsaved changes, replaces itself and starts anew. On the Mac the package is the packed app bundle, on Windows the installer, which runs with a progress window only.

- **The key.** The signature is the Tauri updater's own (minisign) and has nothing to do with a certificate from Apple or Microsoft, so the unsigned beta can update itself. The public key is `plugins.updater.pubkey` in `tauri.conf.json`; the private key exists only as the Actions secret and wherever it was created. Created with `bun run tauri signer generate -w ~/.tauri/urahn-updater.key` in `apps/desktop`. **Keep the private key.** An installed app accepts only updates signed with it; with a new key, everyone has to install by hand once more.
- **Where it is switched on.** `tauri.release.conf.json` asks the build for update packages and signatures (`createUpdaterArtifacts`); only the workflow passes it, so a local `tauri build` needs no key. `bun run dev:desktop` never looks for updates.
- **`latest.json`** is written by tauri-action as each build finishes: the version, the changelog of that version as its notes, and per system the address of the package in that release and its signature. The universal Mac build is listed for both kinds of Mac. The last job publishes only when all three systems are in it.
- **Trying it** takes two releases: install one, publish a higher one, start the first again. v0.1.0 has no updater and is replaced by hand.

## Microsoft Store

The Windows build also yields an MSIX package for the Microsoft Store (D-80): the step "Pack the Store package" packs the program the installer was built from (`apps/desktop/scripts/msix.ts`) and keeps `Urahn_<version>_x64.msix` with the run, as the artifact `Urahn_Microsoft_Store`. It is not published in the release: the Store signs it once it is submitted, and only then can it be installed.

- **Identity.** Reserving the name "Urahn" in Partner Center gives the package its identity (Product management > Product identity): `Package/Identity/Name`, `Package/Identity/Publisher` (`CN=…`) and `Package/Properties/PublisherDisplayName`. They are in `apps/desktop/msix/identity.json` (Store ID `9NSV9J93B25T`, reserved 2026-12-09; the reservation lapses unless a package is submitted within three months). Without them the step only warns. The file types come from `bundle.fileAssociations`, the languages from `LOCALES`.
- **Submitting.** In Partner Center, a new submission of the app, Packages: upload the `.msix` from the run of the release. The version is the app's with a fourth number 0 (`0.3.0.0`); the Store only takes a higher one than before.
- **Updates.** The app from the Store notices that it runs from a package and neither looks for updates nor offers to (`src-tauri/src/packaged.rs`); the Store updates it. The installer from the site keeps its own updates.
- **WebView2.** The installer brings a bootstrapper for the WebView2 runtime; the package does not. Windows 11 has the runtime, and Windows 10 gets it with Edge's updates; a Windows 10 without it shows an empty window. Not tried on a clean machine.
- **Trying a package** before submitting it needs a signature: `winapp cert generate` and `winapp pack` with that certificate, or sign the `.msix` with `signtool` and a test certificate installed on that machine.

## Not there yet

- Updates were not yet run on a real Mac or Windows machine. Open there: whether Gatekeeper or SmartScreen object to the replaced, unsigned app, and whether macOS asks again for permissions the app was given, since an ad-hoc signature differs from build to build.
- No release notes in the app, no choice to skip a version, no automatic installing in the background.
