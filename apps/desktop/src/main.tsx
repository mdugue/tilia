import { App } from "@tilia/ui";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { installNativeShell } from "./native/index";
import { createDesktopPlatform } from "./platform/index";

import "@tilia/ui/styles.css";

// Touches no Tauri API until a method is called, so it is safe at import time.
const platform = createDesktopPlatform();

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
