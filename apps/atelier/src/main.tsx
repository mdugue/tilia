import "./index.css";
import { App, rootOptions } from "@urahn/ui";
import { extendApp } from "@urahn/ui/extension";
import { createWebPlatform } from "@urahn/web/platform";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { createExtension } from "./extension";
import { createResearch } from "./research/client";

// The app of Urahn as it is, with a search the server of Atelier runs. Its
// projects are this address's own: a tree comes over as a file (Atelier ADR 001).
const platform = createWebPlatform();
extendApp(createExtension(createResearch()));

// Test hook for `apps/atelier/e2e`, the one of the web app (ADR 011).
const e2eFixture = new URLSearchParams(location.search).get("e2e");
if (e2eFixture) {
  const { seedE2eProject } = await import("@urahn/web/e2e-hook");
  await seedE2eProject(platform, e2eFixture);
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
