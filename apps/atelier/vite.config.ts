import tailwindcss from "@tailwindcss/vite";
import { buildInfoDefine } from "@urahn/ui/build-info";
import { licensesPlugin } from "@urahn/ui/licenses";
import { outdatedPlugin } from "@urahn/ui/outdated";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { version } from "../../package.json" with { type: "json" };
import { accountsInDev } from "./scripts/accounts-in-dev.ts";
import { researchInDev } from "./scripts/research-in-dev.ts";

const HOSTING_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
};
// Beside the web app's 5173, so both can run at once.
const DEV_PORT = 5174;

export default defineConfig({
  build: { target: "es2023" },
  define: buildInfoDefine({
    commit: process.env.VERCEL_GIT_COMMIT_SHA,
    version,
  }),
  optimizeDeps: { exclude: ["@sqlite.org/sqlite-wasm"] },
  plugins: [
    react(),
    tailwindcss(),
    outdatedPlugin({ kind: "web" }),
    licensesPlugin({ appFolder: import.meta.dirname }),
    accountsInDev(),
    researchInDev(),
  ],
  // The marks of the web app: the same Urahn.
  publicDir: "../web/public",
  server: { headers: HOSTING_HEADERS, port: DEV_PORT, strictPort: true },
  worker: { format: "es" },
});
