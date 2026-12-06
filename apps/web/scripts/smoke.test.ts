import { expect, test } from "bun:test";

import { hasBuild, runSmoke } from "./smoke";

const SMOKE_TIMEOUT_MS = 90_000;
const skipped =
  Bun.env.URAHN_SKIP_BROWSER === "1" ||
  typeof Bun.WebView !== "function" ||
  // Bun.WebView defaults to WKWebView, which exists on macOS only.
  process.platform !== "darwin" ||
  !(await hasBuild());

test.skipIf(skipped)(
  "production build works in a real browser engine (OPFS, reload, offline)",
  async () => {
    const lines: string[] = [];
    const outcome = await runSmoke({
      backend: "webkit",
      ephemeral: false,
      log: (line) => {
        lines.push(line);
      },
    });
    expect(outcome.report.persistence).toBe("opfs");
    expect(outcome.report.migrations).toBeGreaterThan(0);
    expect(outcome.afterReload.steps).toHaveLength(2);
    expect(outcome.offline?.steps).toHaveLength(2);
    expect(outcome.offline?.crossOriginIsolated).toBe(false);
  },
  SMOKE_TIMEOUT_MS
);

test.skipIf(skipped)(
  "falls back to memory without OPFS and says so",
  async () => {
    const lines: string[] = [];
    const outcome = await runSmoke({
      backend: "webkit",
      ephemeral: true,
      log: (line) => {
        lines.push(line);
      },
    });
    expect(outcome.report.persistence).toBe("memory");
    expect(outcome.report.persistenceReason).not.toBe("");
    expect(outcome.afterReload.steps).toEqual(["memory fallback kept nothing"]);
  },
  SMOKE_TIMEOUT_MS
);

// Chromium is the only engine with folder access; opt-in because it needs an
// installed Chrome: URAHN_SMOKE_CHROME=1 bun test apps/web
test.skipIf(skipped || Bun.env.URAHN_SMOKE_CHROME !== "1")(
  "folder mode keeps a valid project folder (Chrome)",
  async () => {
    const lines: string[] = [];
    const outcome = await runSmoke({
      backend: "chrome",
      ephemeral: false,
      log: (line) => {
        lines.push(line);
      },
    });
    expect(outcome.report.folder?.databaseBytes).toBeGreaterThan(0);
    expect(outcome.report.steps).toContain("folder mode");
    expect(outcome.afterReload.steps).toHaveLength(3);
  },
  SMOKE_TIMEOUT_MS
);
