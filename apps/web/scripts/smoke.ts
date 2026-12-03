// Real-browser smoke test of the production build (`bun run build` first).
//   bun apps/web/scripts/smoke.ts [--backend=webkit|chrome] [--ephemeral]
// Serves `dist/` with the COOP/COEP headers, drives the page through
// Bun.WebView and runs the scenario from `src/smoke-hook.ts` inside it.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import type { SmokeReport, SmokeVerification } from "../src/smoke-hook";

export interface SmokeOptions {
  backend: "webkit" | "chrome";
  /** Without a data directory the browser profile is in-memory only. */
  ephemeral: boolean;
  log: (line: string) => void;
}

export interface SmokeOutcome {
  report: SmokeReport;
  afterReload: SmokeVerification;
  /** `null` when no service worker took control (offline run skipped). */
  offline: SmokeVerification | null;
}

const DIST_DIR = path.join(import.meta.dir, "..", "dist");
const HOOK_TIMEOUT_MS = 20_000;
const POLL_MS = 100;
const RELOAD_SETTLE_MS = 1000;
const SERVICE_WORKER_WAIT_MS = 8000;
export const ISOLATION_HEADERS = {
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Opener-Policy": "same-origin",
};

export const hasBuild = async (): Promise<boolean> =>
  await Bun.file(path.join(DIST_DIR, "index.html")).exists();

/**
 * Serves the production build. `extra` answers paths the build does not
 * have (the end-to-end suite adds its fixtures that way).
 */
export const serveDist = (
  extra?: (pathname: string) => Promise<Response | undefined>
): ReturnType<typeof Bun.serve> =>
  Bun.serve({
    fetch: async (request) => {
      const { pathname } = new URL(request.url);
      const own = await extra?.(pathname);
      if (own) {
        return own;
      }
      const relative = path
        .normalize(decodeURIComponent(pathname))
        .replace(/^\/+/u, "");
      const candidate = Bun.file(path.join(DIST_DIR, relative || "index.html"));
      const file = (await candidate.exists())
        ? candidate
        : Bun.file(path.join(DIST_DIR, "index.html"));
      return new Response(file, { headers: ISOLATION_HEADERS });
    },
    hostname: "127.0.0.1",
    port: 0,
  });

const waitFor = async (
  view: Bun.WebView,
  expression: string,
  timeoutMs: number
): Promise<boolean> => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await view.evaluate<boolean>(expression)) {
      return true;
    }
    await Bun.sleep(POLL_MS);
  }
  return false;
};

/**
 * `reload()` can resolve before the new document exists (seen with WebKit
 * and a controlling service worker); an `evaluate` issued in that gap never
 * settles. Give the navigation time to commit first.
 */
const RELOAD_MARKER = "__urahnBeforeReload";

/**
 * Reloads and waits until the OLD document is really gone. WebKit keeps it
 * alive until the new response commits, so `view.loading` alone can report
 * "done" while the previous page (and its in-memory state) still answers.
 */
const reload = async (view: Bun.WebView): Promise<void> => {
  await view.evaluate(`(window.${RELOAD_MARKER} = true, 1)`);
  await view.reload();
  await Bun.sleep(RELOAD_SETTLE_MS);
  while (view.loading) {
    await Bun.sleep(POLL_MS);
  }
  const replaced = await waitFor(
    view,
    `typeof window.${RELOAD_MARKER} === "undefined"`,
    HOOK_TIMEOUT_MS
  );
  if (!replaced) {
    throw new Error("The page did not reload.");
  }
};

const waitForHook = async (view: Bun.WebView): Promise<void> => {
  const found = await waitFor(
    view,
    "typeof window.urahnSmoke === 'object'",
    HOOK_TIMEOUT_MS
  );
  if (!found) {
    throw new Error("The page never exposed window.urahnSmoke.");
  }
};

/** Runs the in-page call and turns a page-side rejection into a message. */
const callHook = async <T>(view: Bun.WebView, call: string): Promise<T> => {
  const outcome = await view.evaluate<{ value?: T; error?: string }>(
    `(async () => { try { return { value: await ${call} }; } catch (error) { return { error: String(error) + "\\n" + String(error && error.stack) }; } })()`
  );
  if (outcome.error !== undefined || outcome.value === undefined) {
    throw new Error(
      `In-page smoke run failed: ${outcome.error ?? "no result"}`
    );
  }
  return outcome.value;
};

export const runSmoke = async (
  options: SmokeOptions
): Promise<SmokeOutcome> => {
  const { log } = options;
  const server = serveDist();
  const url = `http://127.0.0.1:${server.port}/?smoke`;
  const directory = await mkdtemp(path.join(tmpdir(), "urahn-smoke-"));
  const view = new Bun.WebView({
    backend: options.backend,
    console: (type, ...args) => {
      log(`[page ${type}] ${args.map(String).join(" ")}`);
    },
    dataStore: options.ephemeral ? "ephemeral" : { directory },
  });
  let serverRunning = true;
  try {
    await view.navigate(url);
    await waitForHook(view);
    const report = await callHook<SmokeReport>(view, "window.urahnSmoke.run()");
    log(`run: persistence=${report.persistence} ${report.steps.join(", ")}`);

    const serviceWorkerActive = await waitFor(
      view,
      "Boolean(navigator.serviceWorker && navigator.serviceWorker.controller) || (async () => { const r = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); return Boolean(r && r.active); })()",
      SERVICE_WORKER_WAIT_MS
    );

    await reload(view);
    await waitForHook(view);
    const verifyCall = `window.urahnSmoke.verify(${JSON.stringify(report)})`;
    const afterReload = await callHook<SmokeVerification>(view, verifyCall);
    log(`reload: ${afterReload.steps.join(", ")}`);

    let offline: SmokeVerification | null = null;
    if (serviceWorkerActive && report.persistence === "opfs") {
      await server.stop(true);
      serverRunning = false;
      await reload(view);
      await waitForHook(view);
      // The folder project was forgotten by the first verification.
      const offlineReport = { ...report, folder: null };
      offline = await callHook<SmokeVerification>(
        view,
        `window.urahnSmoke.verify(${JSON.stringify(offlineReport)})`
      );
      log(`offline: ${offline.steps.join(", ")}`);
    }
    return { afterReload, offline, report };
  } finally {
    view.close();
    Bun.WebView.closeAll();
    if (serverRunning) {
      await server.stop(true);
    }
    await rm(directory, { force: true, recursive: true });
  }
};

if (import.meta.main) {
  if (!(await hasBuild())) {
    console.error("No build found. Run `bun run --filter @urahn/web build`.");
    process.exit(1);
  }
  const backend = Bun.argv.includes("--backend=chrome") ? "chrome" : "webkit";
  const outcome = await runSmoke({
    backend,
    ephemeral: Bun.argv.includes("--ephemeral"),
    log: (line) => {
      console.info(line);
    },
  });
  console.info(JSON.stringify(outcome, null, 2));
  console.info(`smoke OK (${backend})`);
  process.exit(0);
}
