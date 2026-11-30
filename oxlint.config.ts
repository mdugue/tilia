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
  ],
  options: { typeAware: true },
  overrides: [
    {
      // A package's public entry point is the one place a barrel is wanted.
      files: [
        "packages/*/src/index.ts",
        "packages/*/src/testing/index.ts",
        "**/schema/index.ts",
      ],
      rules: { "oxc/no-barrel-file": "off" },
    },
  ],
  rules: {
    // Storage and file IO are sequential on purpose (ordering, one connection).
    "no-await-in-loop": "off",
    // Binary formats (UUIDv7, ANSEL, ZIP, hashes) need bit operations.
    "no-bitwise": "off",
  },
});
