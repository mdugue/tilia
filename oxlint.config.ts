import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import drizzle from "ultracite/oxlint/drizzle";
import playwright from "ultracite/oxlint/playwright";
import { scopePlaywright } from "ultracite/oxlint/playwright/js-plugins";
import react from "ultracite/oxlint/react";

// eslint-plugin-playwright, for the end-to-end suite only (the video
// recorder waits for the camera on purpose).
const E2E_FILES = ["apps/web/e2e/**/*.ts"];
const playwrightJsPlugins = scopePlaywright({ files: E2E_FILES });

// Rationale for every deviation from the presets: docs/DECISIONS.md (D-03).
export default defineConfig({
  env: core.env,
  extends: [core, react, drizzle, playwright, playwrightJsPlugins],
  ignorePatterns: [
    ...core.ignorePatterns,
    "**/src-tauri/target",
    "**/src-tauri/gen",
    "**/*.generated.ts",
    "**/dev-dist",
    // Plain JavaScript for the service worker scope, which no tsconfig
    // describes.
    "apps/site/public/sw.js",
    // Installed skills (`skills-lock.json`) bring example code of their own.
    ".agents/**",
    ".claude/skills/**",
  ],
  jsPlugins: playwrightJsPlugins.jsPlugins,
  options: { typeAware: true },
  overrides: [
    {
      // The suite's own shape (ADR 011, the e2e-tests skill): flat tests
      // through `e2e()`, steps in harness/ that assert, German titles, rows
      // picked by position where a list has an order, and structural
      // locators where a role cannot reach (a parent, the focus, <html>).
      files: E2E_FILES,
      rules: {
        "playwright/expect-expect": [
          "error",
          {
            assertFunctionNames: [
              "cancelEdit",
              "openWelcome",
              "saveRecord",
              "untouched",
            ],
            assertFunctionPatterns: ["^expect"],
          },
        ],
        "playwright/max-expects": "off",
        "playwright/no-conditional-in-test": "off",
        "playwright/no-nth-methods": "off",
        "playwright/no-raw-locators": "off",
        "playwright/no-standalone-expect": "off",
        "playwright/no-template-literal-title": "off",
        "playwright/prefer-ending-with-an-expect": "off",
        "playwright/prefer-locator": "off",
        "playwright/prefer-lowercase-title": "off",
        "playwright/require-hook": "off",
        "playwright/require-top-level-describe": "off",
      },
    },
    {
      // Packages expose modules through index files; apps must not.
      files: ["packages/**/index.ts"],
      rules: { "oxc/no-barrel-file": "off" },
    },
  ],
  rules: {
    // Storage and file IO are sequential on purpose (ordering, one connection).
    "no-await-in-loop": "off",
    // Two modules that need each other share a third one. Types count too:
    // a circle of types is one import away from a circle at runtime (D-159).
    "import/no-cycle": ["error", { ignoreTypes: false }],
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
  // The suite's test function is `e2e()` (apps/web/e2e/harness/e2e.ts).
  settings: { playwright: { globalAliases: { test: ["e2e"] } } },
});
