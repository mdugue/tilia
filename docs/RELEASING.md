# Releasing the desktop app

The installers for macOS and Windows are built by GitHub Actions (`.github/workflows/release.yml`) and published as a release in the public repository `mdugue/urahn-releases`. That repository holds nothing but the releases, so the source stays where it is. The site (`apps/site`) links to `releases/latest/download/<file>` and therefore always offers the newest one.

## One-time setup

1. Create the public repository `mdugue/urahn-releases` with a README (a release needs a commit to hang its tag on).
2. Create a fine-grained personal access token that may access only that repository, with "Contents: read and write".
3. Store it in `mdugue/tilia` as the Actions secret `RELEASES_TOKEN`.

`TREE_UTILE_TOKEN` is needed as in the QA workflow.

## Publishing a version

1. Set the version in `apps/desktop/src-tauri/tauri.conf.json` (and, to keep them in step, in `apps/desktop/src-tauri/Cargo.toml` and the `package.json` files) and merge that to `main`.
2. Tag that commit `v<version>` and push the tag: `git tag v0.1.0 && git push origin v0.1.0`.
3. The workflow builds both installers, names them `Urahn_macOS_universal.dmg` and `Urahn_Windows_x64-setup.exe`, adds `SHA256SUMS.txt` and creates the release. The run fails early when the tag and the version differ.

A release must not be marked as a pre-release: `releases/latest` skips those, and the links on the site would keep pointing at the one before.

To try a build without publishing, start the workflow by hand ("Run workflow"). The installers are then kept as artifacts of the run for 14 days.

## Signing

The beta is not signed with a certificate.

- **macOS**: the app carries an ad-hoc signature (`signingIdentity: "-"` in `tauri.macos.conf.json`), which Apple silicon requires to run a program at all. Gatekeeper still stops the first start; the site explains the way through System Settings.
- **Windows**: the installer is unsigned and SmartScreen warns once.

With an Apple Developer ID the workflow gets the secrets `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY` and, for notarization, `APPLE_API_ISSUER`, `APPLE_API_KEY` and `APPLE_API_KEY_PATH`; Tauri picks them up from the environment of the build step. The install notes on the site (`apps/site/src/content/*.ts`) are then shortened.

## Not there yet

There is no automatic update: a new version is installed over the old one by hand. The Tauri updater needs its own key pair and a `latest.json` next to the installers.
