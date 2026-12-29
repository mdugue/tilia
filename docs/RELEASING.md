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

### When no Mac is free

GitHub cancels a job that no machine took within about 15 minutes, and it is short of Macs with Apple silicon: from 2026-12-22 to 2026-12-29 it cancelled 29 of 51 Mac jobs, among them the installers of 0.6.0 and 0.7.0. So the Mac installer first asks for a Mac with Intel (`macos-26-intel`), which builds the same universal app. If none comes, the workflow "Lost Macs" (`scripts/rerun-lost-macs.sh`) starts the lost job again, on Apple silicon the next time and then in turns, up to eight attempts or about two hours. It never repeats a job that ran and failed, nor a run someone cancelled. Until then the release is a draft. Once GitHub has Macs enough, `runs-on` in `release.yml` and `qa.yml` can go back to `macos-latest`.

The notes of a release and of `latest.json` come from the story of the version, in English (`apps/site/scripts/release-notes.ts`, see "The story of a version"), with a link to the version on the site. A version without a story is told by its section of `CHANGELOG.md` the same way, grouped by kind, without links to commits and pull requests of this repository (the repository will be private).

## What's new, on the site

`urahn.app/neu/` (`/en/whats-new/`) shows every version of `CHANGELOG.md` and, above them, "Schon in der Web-App": what was merged into `main` after the last version. The web app is published with every merge, the desktop app only with a version, so that block is what the web app has ahead. The site is built anew on every push to `main` and reads it then (`apps/site/scripts/changes.ts`): the version from `.release-please-manifest.json`, the commits from the GitHub API between its tag and the commit being built, `feat`, `fix`, `perf` and `revert` as the changelog takes them (its sections come from `release-please-config.json`). If GitHub does not answer, the block is left out and the versions are still shown. For a private repository the Vercel project `urahn-site` needs `GITHUB_TOKEN`, a fine-grained token with "Contents: read" on this repository only.

A version with a story (next section) is shown as its story tells it, and so is "Schon in der Web-App" while the story of the coming version is merged and its release is not. The page of all versions shows each version's headline and highlights and links to the version's own page (`/neu/<version>/`, `/en/whats-new/<version>/`), which lists every change; the versions are also an Atom feed (`/neu/feed.xml`) and in the sitemap (D-116). Without a story, what the web app has ahead is one list to open, and a released version shows its changelog on its own page.

## The story of a version

The changelog is the complete record, one line per pull request in the order of the alphabet. A user wants to know what matters and what it is good for, so each version gets a story (D-81), the way Linear, Raycast and incident.io write theirs: a headline, one to three highlights of two or three sentences with where they are seen, then the other new things and the fixes, each under the part of Urahn it touches (`AREAS` in `apps/site/src/stories.ts`). It is written in all five languages of the app, since the site shows it in each of them, and posts take it up. The page "Neu in Urahn" and the notes of the release are built from it.

1. **In each pull request.** A `feat` or `fix` fills the section "For users" of the pull request template: why someone would care, whether it is a highlight, and where it is seen in the demo family.
2. **When the release pull request is open,** the story of its version is drafted from the release pull request, those sections and the diffs, as a file `apps/site/src/content/stories/<version>.ts` with its line in `stories.ts`, in a pull request of its own titled `docs: release story <version>`. Not in the release pull request: release-please writes its branch anew with every push to `main`, and a commit on it would be lost. Every pull request of the version is a highlight, a line, or left out on purpose (`omitted`: a new recording of a tutorial, a link to a channel). A highlight can carry a screenshot (`shot`): the place in `picture`, taken with the demo family in a 960 × 600 window at twice the pixels, in German and English, light and dark, saved as `apps/site/public/shots/<name>-<locale>-<scheme>.webp` and a 960 wide copy `…-960.webp` (`apps/site/src/__tests__/news.test.ts` fails on a missing one). The first highlight with a picture stands for the version on the page of all versions, unless the story has a `hero`: a scene of layered paper that shows the idea of the version without words, `apps/site/public/heroes/<version>.webp` (1920 × 1200) and `…-960.webp`; `bun scripts/og-images.ts` in `apps/site` draws `…-share.jpg` from it, which a shared link to the version shows. It uses only portraits of the demo family.
3. **Read, change, merge** the story, then merge the release pull request as before.

Tests (`apps/site/src/__tests__/stories.test.ts`, `wording.test.ts`) hold every language complete, the texts short, no link or reference into this repository, the words that make a text sound machine-written, and that a released version's story speaks of every pull request in its changelog section. A pull request that came in after the story was written is still shown, in its changelog words, until the story gets a line for it; on `main` that test then fails until it does.

How the stories are written: as for the site (`writing-site-texts` skill), "wir" where Urahn speaks of itself, no dates promised, the user's gain first ("what can I do now that I could not before"). Spanish with "tú", French with "vous", Portuguese Brazilian with "você", and the words the app uses in each language (`packages/ui/src/i18n/locales`).

## Signing

**Windows**: the installer is unsigned and SmartScreen warns once. The Store signs its own package.

**macOS**: the release workflow signs the app with a Developer ID, has Apple notarize it and attaches Apple's ticket, as soon as these five Actions secrets are in `mdugue/tilia` (D-163). Without any of them the app keeps the ad-hoc signature (`signingIdentity: "-"` in `tauri.macos.conf.json`), which Apple silicon requires to run a program at all, and Gatekeeper stops the first start. With only some of them the build fails and names the missing ones.

| Secret | What it is |
| --- | --- |
| `APPLE_CERTIFICATE` | the certificate "Developer ID Application" with its private key, a `.p12` file as base64 |
| `APPLE_CERTIFICATE_PASSWORD` | the password given when the `.p12` was exported |
| `APPLE_API_ISSUER` | the issuer ID of the App Store Connect API |
| `APPLE_API_KEY` | the key ID of the API key |
| `APPLE_API_KEY_P8` | the content of the key file `AuthKey_<key ID>.p8` |

After the build the workflow checks the signature and the ticket in the disk image and in the update package; if one is missing, the release stays a draft.

### Setting it up

It takes a paid membership in the Apple Developer Program, and the certificate can only be made by the Account Holder.

1. **Request.** On the Mac: Keychain Access, menu Keychain Access > Certificate Assistant > "Request a Certificate From a Certificate Authority…", with the address of the Apple Account, "Saved to disk". This also creates the private key in the login keychain.
2. **Certificate.** On [developer.apple.com/account/resources/certificates](https://developer.apple.com/account/resources/certificates/list): "+", "Developer ID Application" (not "Apple Distribution", which is for the App Store), upload the request, download the `.cer` and open it with a double-click.
3. **Export.** In Keychain Access under "My Certificates": right-click "Developer ID Application: …", Export, format `.p12`, with a new password. Keep the file and the password in the password manager.
4. **API key.** In [App Store Connect](https://appstoreconnect.apple.com/access/integrations/api), Users and Access > Integrations > App Store Connect API: ask for access once, then create a **team key** with the role "Developer" (an individual key cannot notarize). The issuer ID stands above the list, the key ID in it. The `.p8` can be downloaded only once.
5. **Secrets.** In the folder with the two files; the commands without a value ask for it, so it does not end up in the shell history:

   ```sh
   base64 -i certificate.p12 | gh secret set APPLE_CERTIFICATE -R mdugue/tilia
   gh secret set APPLE_CERTIFICATE_PASSWORD -R mdugue/tilia
   gh secret set APPLE_API_ISSUER -R mdugue/tilia
   gh secret set APPLE_API_KEY -R mdugue/tilia
   gh secret set APPLE_API_KEY_P8 -R mdugue/tilia < AuthKey_XXXXXXXXXX.p8
   ```

6. **Try it** with "Run workflow" and no tag, not with a release: the workflow waits for Apple, and the first submission of a new account can take much longer than the usual minutes. Download the disk image of that run in a browser and open the app: macOS should only ask whether to open something from the internet.

The certificate belongs to the account and not to the app: no App ID has to be registered at Apple for it, and it does not depend on `identifier` in `tauri.conf.json`.

### Renewing the certificate

The certificate runs out on 28 January 2028 (membership: every December). Make a new one before that, steps 1 to 3 and the first two secrets again. Versions already released go on starting, because their signatures carry a time stamp; only new builds need the new certificate.

## Updates

An installed app looks for a newer version a few seconds after it started and when "Nach Updates suchen …" is chosen (app menu on the Mac, Help on Windows): `apps/desktop/src/native/update.ts`. It reads `latest.json` from the newest release, and if the version there is higher than its own, it asks; agreed to, it loads the package, checks its signature, asks about unsaved changes, replaces itself and starts anew. On the Mac the package is the packed app bundle, on Windows the installer, which runs with a progress window only.

- **The key.** The signature is the Tauri updater's own (minisign) and has nothing to do with a certificate from Apple or Microsoft: the unsigned app can update itself, and to a signed one as well. The public key is `plugins.updater.pubkey` in `tauri.conf.json`; the private key exists only as the Actions secret and wherever it was created. Created with `bun run tauri signer generate -w ~/.tauri/urahn-updater.key` in `apps/desktop`. **Keep the private key.** An installed app accepts only updates signed with it; with a new key, everyone has to install by hand once more.
- **Where it is switched on.** `tauri.release.conf.json` asks the build for update packages and signatures (`createUpdaterArtifacts`); only the workflow passes it, so a local `tauri build` needs no key. `bun run dev:desktop` never looks for updates.
- **`latest.json`** is written by tauri-action as each build finishes: the version, the changelog of that version as its notes, and per system the address of the package in that release and its signature. The universal Mac build is listed for both kinds of Mac. The last job publishes only when all three systems are in it.
- **Trying it** takes two releases: install one, publish a higher one, start the first again. v0.1.0 has no updater and is replaced by hand.

### The identifier

`identifier` in `tauri.conf.json` is `app.urahn`; up to 0.6.0 it was `fyi.manuel.urahn` (D-176). The updater never compares it, so an installed app updates itself across the change. The projects are not touched either; they are folders in `Documents/Urahn` or wherever they were put. What the system files under the identifier is fetched at the first start (`apps/desktop/src-tauri/src/takeover.rs`): `projects.json` with the projects outside `Documents/Urahn`, the position of the window, and the storage of the web view (language, look, filters, the last project, the choice to send no error reports). The old files stay where they are.

What cannot be fetched is the access to folders granted by macOS, so it asks once more. Do not change the identifier again: a store ties a published app to it.

## Microsoft Store

The Windows build also yields an MSIX package for the Microsoft Store (D-80): the step "Pack the Store package" packs the program the installer was built from (`apps/desktop/scripts/msix.ts`) and keeps `Urahn_<version>_x64.msix` with the run, as the artifact `Urahn_Microsoft_Store`. It is not published in the release: the Store signs it once it is submitted, and only then can it be installed.

- **Identity.** Reserving the name "Urahn" in Partner Center gives the package its identity (Product management > Product identity): `Package/Identity/Name`, `Package/Identity/Publisher` (`CN=…`) and `Package/Properties/PublisherDisplayName`. They are in `apps/desktop/msix/identity.json` (Store ID `9NSV9J93B25T`, public in the Store since 2026-12-14). Without them the step only warns. The file types come from `bundle.fileAssociations`, the languages from `LOCALES`.
- **Submitting.** In Partner Center, a new submission of the app, Packages: upload the `.msix` from the run of the release. The version is the app's with a fourth number 0 (`0.3.0.0`); the Store only takes a higher one than before.
- **Updates.** The app from the Store notices that it runs from a package and neither looks for updates nor offers to (`src-tauri/src/packaged.rs`); the Store updates it. The installer from the site keeps its own updates.
- **WebView2.** The installer brings a bootstrapper for the WebView2 runtime; the package does not. Windows 11 has the runtime, and Windows 10 gets it with Edge's updates; a Windows 10 without it shows an empty window. Not tried on a clean machine.
- **Trying a package** before submitting it needs a signature: `winapp cert generate` and `winapp pack` with that certificate, or sign the `.msix` with `signtool` and a test certificate installed on that machine.

## Not there yet

- Updates were not yet run on a real Mac or Windows machine. Open there: whether Gatekeeper or SmartScreen object to the replaced, unsigned app.
- The step from an unsigned Mac app to a signed one was read in the updater's code, not tried: it checks only its own signature and puts the new bundle in the old one's place. macOS asks once more for access to folders, because it ties a permission to the identifier and the signature; from then on the signature stays the same from version to version.
- No release notes in the app, no choice to skip a version, no automatic installing in the background.
