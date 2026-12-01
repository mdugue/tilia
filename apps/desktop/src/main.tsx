import { App } from "@tilia/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { installNativeShell } from "./native/index";
import { platformOf } from "./native/platform";
import {
  disableViewTransitions,
  supportsViewTransitions,
} from "./native/transitions";
import { createDesktopPlatform } from "./platform/index";

import "@tilia/ui/styles.css";

// Touches no Tauri API until a method is called, so it is safe at import time.
const platform = createDesktopPlatform();

// Before the first render: React looks the API up on every page change.
if (!supportsViewTransitions(platformOf(navigator.userAgent))) {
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
