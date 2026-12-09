import { App, startErrorReports } from "@urahn/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { installNativeShell } from "./native/index";
import { installOpenedFiles } from "./native/opened";
import { hostPlatform } from "./native/platform";
import {
  disableViewTransitions,
  supportsViewTransitions,
} from "./native/transitions";
import { createDesktopPlatform } from "./platform/index";
import { createSystemOpener } from "./platform/opened";
import { createProjectManager } from "./platform/projects";
import { createTauriDeps } from "./platform/tauri";

import "@urahn/ui/styles.css";

// Before anything else, so a start that fails is reported too. Only the
// published app is built with an address for reports.
startErrorReports({
  app: "desktop",
  dsn: import.meta.env.VITE_ERROR_REPORTS_DSN,
  release: import.meta.env.VITE_URAHN_RELEASE,
});

// Touches no Tauri API until a method is called, so it is safe at import time.
const deps = createTauriDeps();
const projects = createProjectManager(deps);
const platform = createDesktopPlatform(deps, projects);

// Before the first render: React looks the API up on every page change.
if (!supportsViewTransitions(hostPlatform())) {
  disableViewTransitions(Document.prototype);
  document.documentElement.dataset.motion = "plain";
}

const container = document.querySelector("#root");
if (container === null) {
  throw new Error("Missing #root element");
}

createRoot(container).render(
  <StrictMode>
    <App platform={platform} />
  </StrictMode>
);

installNativeShell();
installOpenedFiles(createSystemOpener(deps.fs, projects));
