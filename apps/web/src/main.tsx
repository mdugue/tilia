import "./index.css";
import { App, rootOptions, startErrorReports } from "@urahn/ui";
import { SESSION_KEYS } from "@urahn/ui/storage-keys";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { reloadWhenPartsAreMissing } from "./missing-parts";
import { createWebPlatform } from "./platform";
import { countVisit } from "./visits";

// Before anything else, so a start that fails is reported too. Without an
// address for reports (dev, previews, tests) this does nothing.
startErrorReports({
  app: "web",
  dsn: import.meta.env.VITE_ERROR_REPORTS_DSN,
  release: import.meta.env.VITE_URAHN_RELEASE,
});
countVisit();
// The app's own files loaded: the guard in index.html may help again.
try {
  sessionStorage.removeItem(SESSION_KEYS.startAfresh);
} catch {
  // Storage blocked by the browser: the guard could not note anything.
}
reloadWhenPartsAreMissing(import.meta.env.VITE_URAHN_RELEASE ?? "dev");

// Test hook for `scripts/smoke.ts`: dev builds and `?smoke` only. With
// `?smoke` the folder picker is replaced by a scratch directory in OPFS.
const smokeRequested = new URLSearchParams(location.search).has("smoke");
const smoke =
  import.meta.env.DEV || smokeRequested ? await import("./smoke-hook") : null;

// Test hook for `apps/web/e2e` (ADR 011): `?e2e=<fixture>` only.
const params = new URLSearchParams(location.search);
const e2eFixture = params.get("e2e");
// Whatever goes wrong with it, the app still starts.
const loadE2eHook = async () => {
  try {
    return await import("./e2e-hook");
  } catch (error) {
    console.error(error);
    return null;
  }
};
const e2e = e2eFixture ? await loadE2eHook() : null;

// The platform owns a Web Worker: create it once, outside of React.
const platform = createWebPlatform({
  ...(smoke && smokeRequested ? smoke.smokePlatformOptions : {}),
  ...e2e?.e2ePlatformOptions(params),
});
smoke?.installSmokeHook(platform);

if (e2e && e2eFixture) {
  // Whatever goes wrong here, the app still starts.
  try {
    await e2e.seedE2eProject(platform, e2eFixture);
  } catch (error) {
    console.error(error);
  }
}

const container = document.querySelector("#root");
if (!container) {
  throw new Error("Missing #root element.");
}

createRoot(container, rootOptions).render(
  <StrictMode>
    <App platform={platform} />
  </StrictMode>
);
