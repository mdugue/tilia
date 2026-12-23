import "./index.css";
import { App, rootOptions } from "@urahn/ui";
import { createWebPlatform } from "@urahn/web/platform";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { createResearch } from "./research";

// The app of Urahn as it is, with a search the server of Atelier runs. Its
// projects are this address's own: a tree comes over as a file (ADR 019).
const platform = createWebPlatform({ research: createResearch() });

const container = document.querySelector("#root");
if (!container) {
  throw new Error("Missing #root element.");
}

createRoot(container, rootOptions).render(
  <StrictMode>
    <App platform={platform} />
  </StrictMode>
);
