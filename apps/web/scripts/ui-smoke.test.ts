import { expect, test } from "bun:test";

import { hasBuild } from "./smoke";
import { runUiSmoke } from "./ui-smoke";

const UI_SMOKE_TIMEOUT_MS = 180_000;
const skipped =
  Bun.env.TILIA_SKIP_BROWSER === "1" ||
  typeof Bun.WebView !== "function" ||
  // Bun.WebView defaults to WKWebView, which exists on macOS only.
  process.platform !== "darwin" ||
  !(await hasBuild());

test.skipIf(skipped)(
  "the real UI works end to end in a browser engine",
  async () => {
    const result = await runUiSmoke();
    expect(result.steps).toEqual([
      "welcome screen shown, dismissed and reopened",
      "demo project loaded",
      "rendered 11 views",
      "created a person through the editor",
      "switched language at runtime",
      "project and new person survived a reload",
      "imported a GEDCOM file by drop",
      "exported GEDCOM 7.0",
    ]);
    expect(result.exportedGedcom).toContain("2 VERS 7.0");
    expect(result.exportedGedcom).toContain("1 NAME Karl /Müller/");
    expect(result.exportedGedcom).toContain("3 ROLE WITN");
    expect(result.pageErrors).toEqual([]);
  },
  UI_SMOKE_TIMEOUT_MS
);
