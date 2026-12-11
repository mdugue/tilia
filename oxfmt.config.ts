import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  // Installed skills (`skills-lock.json`) stay as their authors wrote them,
  // and release-please writes the changelog, its manifest and the version in
  // the desktop app's config its own way.
  ignorePatterns: [
    ...(ultracite.ignorePatterns ?? []),
    ".agents/**",
    "CHANGELOG.md",
    ".release-please-manifest.json",
    "apps/desktop/src-tauri/tauri.conf.json",
  ],
});
