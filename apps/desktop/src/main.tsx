import { App } from "@urahn/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { installNativeShell } from "./native/index";
import { hostPlatform } from "./native/platform";
import {
  disableViewTransitions,
  supportsViewTransitions,
} from "./native/transitions";
import { createDesktopPlatform } from "./platform/index";

import "@urahn/ui/styles.css";

// Touches no Tauri API until a method is called, so it is safe at import time.
const platform = createDesktopPlatform();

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
