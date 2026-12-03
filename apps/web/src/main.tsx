import "./index.css";
import { App } from "@tilia/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { createWebPlatform } from "./platform";

// Test hook for `scripts/smoke.ts`: dev builds and `?smoke` only. With
// `?smoke` the folder picker is replaced by a scratch directory in OPFS.
const smokeRequested = new URLSearchParams(location.search).has("smoke");
const smoke =
  import.meta.env.DEV || smokeRequested ? await import("./smoke-hook") : null;

// Test hook for `apps/web/e2e` (ADR 011): `?e2e=<fixture>` only.
const params = new URLSearchParams(location.search);
const e2eFixture = params.get("e2e");
const e2e = e2eFixture ? await import("./e2e-hook") : null;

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

createRoot(container).render(
  <StrictMode>
    <App platform={platform} />
  </StrictMode>
);
