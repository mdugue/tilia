# Releasing the desktop app

The installers for macOS and Windows are built by GitHub Actions (`.github/workflows/release.yml`) and published as a release in the public repository `mdugue/urahn-releases`. That repository holds nothing but the releases, so the source stays where it is. The site (`apps/site`) links to `releases/latest/download/<file>` and therefore always offers the newest one.

## One-time setup

1. Create the public repository `mdugue/urahn-releases` with a README (a release needs a commit to hang its tag on).
2. Create a fine-grained personal access token that may access only that repository, with "Contents: read and write".
3. Store it in `mdugue/tilia` as the Actions secret `RELEASES_TOKEN`.

4. Create the key pair that signs updates (see "Updates") and store the private key as the Actions secret `TAURI_SIGNING_PRIVATE_KEY`, with `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` if the key has a password.

`TREE_UTILE_TOKEN` is needed as in the QA workflow.

## Publishing a version

1. Set the version in `apps/desktop/src-tauri/tauri.conf.json` (and, to keep them in step, in `apps/desktop/src-tauri/Cargo.toml` and the `package.json` files; the app itself and the updater read the one in `tauri.conf.json`) and merge that to `main`.
2. Tag that commit `v<version>` and push the tag: `git tag v0.1.0 && git push origin v0.1.0`.
3. The workflow builds both installers, names them `Urahn_macOS_universal.dmg` and `Urahn_Windows_x64-setup.exe`, adds the update package for the Mac (`Urahn_macOS_universal.app.tar.gz`), `SHA256SUMS.txt` and `latest.json`, and creates the release. The run fails early when the tag and the version differ.

A release must not be marked as a pre-release: `releases/latest` skips those, and the links on the site would keep pointing at the one before. For the same reason a published release is an update for everyone at once: installed apps read `releases/latest/download/latest.json`.

To try a build without publishing, start the workflow by hand ("Run workflow"). The installers are then kept as artifacts of the run for 14 days.

## Signing

The beta is not signed with a certificate.

- **macOS**: the app carries an ad-hoc signature (`signingIdentity: "-"` in `tauri.macos.conf.json`), which Apple silicon requires to run a program at all. Gatekeeper still stops the first start; the site explains the way through System Settings.
- **Windows**: the installer is unsigned and SmartScreen warns once.

With an Apple Developer ID the workflow gets the secrets `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY` and, for notarization, `APPLE_API_ISSUER`, `APPLE_API_KEY` and `APPLE_API_KEY_PATH`; Tauri picks them up from the environment of the build step. The install notes on the site (`apps/site/src/content/*.ts`) are then shortened.

## Updates

An installed app looks for a newer version a few seconds after it started and when "Nach Updates suchen …" is chosen (app menu on the Mac, Help on Windows): `apps/desktop/src/native/update.ts`. It reads `latest.json` from the newest release, and if the version there is higher than its own, it asks; agreed to, it loads the package, checks its signature, asks about unsaved changes, replaces itself and starts anew. On the Mac the package is the packed app bundle, on Windows the installer, which runs with a progress window only.

- **The key.** The signature is the Tauri updater's own (minisign) and has nothing to do with a certificate from Apple or Microsoft, so the unsigned beta can update itself. The public key is `plugins.updater.pubkey` in `tauri.conf.json`; the private key exists only as the Actions secret and wherever it was created. Created with `bun run tauri signer generate -w ~/.tauri/urahn-updater.key` in `apps/desktop`. **Keep the private key.** An installed app accepts only updates signed with it; with a new key, everyone has to install by hand once more.
- **Where it is switched on.** `tauri.release.conf.json` asks the build for update packages and signatures (`createUpdaterArtifacts`); only the workflow passes it, so a local `tauri build` needs no key. `bun run dev:desktop` never looks for updates.
- **`latest.json`** is written by the workflow's last job: the version, and per system the address of the package in that release and its signature. The universal Mac build is listed for both kinds of Mac.
- **Trying it** takes two releases: install one, publish a higher one, start the first again. v0.1.0 has no updater and is replaced by hand.

## Not there yet

- Updates were not yet run on a real Mac or Windows machine. Open there: whether Gatekeeper or SmartScreen object to the replaced, unsigned app, and whether macOS asks again for permissions the app was given, since an ad-hoc signature differs from build to build.
- No release notes in the app, no choice to skip a version, no automatic installing in the background.
- The site still says that new versions are installed by hand (`apps/site/src/content/*.ts`, question about updates); change it with the first release that carries the updater.
