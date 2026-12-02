import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import drizzle from "ultracite/oxlint/drizzle";
import react from "ultracite/oxlint/react";

// Rationale for every deviation from the presets: docs/DECISIONS.md (D-03).
export default defineConfig({
  env: core.env,
  extends: [core, react, drizzle],
  ignorePatterns: [
    ...core.ignorePatterns,
    "**/src-tauri/target",
    "**/src-tauri/gen",
    "**/*.generated.ts",
    "**/dev-dist",
    // Static files served as they are; the service worker there is plain
    // JavaScript for the worker scope, which no tsconfig describes.
    "apps/site/public",
  ],
  options: { typeAware: true },
  overrides: [
    {
      // Packages expose modules through index files; apps must not.
      files: ["packages/**/index.ts"],
      rules: { "oxc/no-barrel-file": "off" },
    },
  ],
  rules: {
    // Storage and file IO are sequential on purpose (ordering, one connection).
    "no-await-in-loop": "off",
    // Binary formats (UUIDv7, ANSEL, ZIP, hashes) need bit operations.
    "no-bitwise": "off",
    // "" means "not recorded" throughout the domain, so `||` on strings and
    // truthiness checks on nullable strings are intended.
    "typescript/prefer-nullish-coalescing": [
      "error",
      { ignorePrimitives: { string: true } },
    ],
    "typescript/strict-boolean-expressions": "off",
  },
});
