import tailwindcss from "@tailwindcss/vite";
import { buildInfoDefine } from "@urahn/ui/build-info";
import { errorReportsPlugin, releaseName } from "@urahn/ui/error-reports";
import { licensesPlugin } from "@urahn/ui/licenses";
import { outdatedPlugin } from "@urahn/ui/outdated";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { version } from "../../package.json" with { type: "json" };

const DEV_SERVER_PORT = 1420;

// Tauri expects a fixed port (`devUrl` in src-tauri/tauri.conf.json) and
// prints Rust errors itself, so Vite must not clear the terminal.
export default defineConfig({
  clearScreen: false,
  // The version an error report (D-67) is about stays the version alone, as
  // the updater knows it; the settings also show the commit the release
  // workflow built.
  define: {
    ...buildInfoDefine({ commit: process.env.GITHUB_SHA, version }),
    "import.meta.env.VITE_URAHN_RELEASE": JSON.stringify(
      releaseName({ version })
    ),
  },
  plugins: [
    react(),
    tailwindcss(),
    outdatedPlugin({ kind: "desktop" }),
    licensesPlugin({
      appFolder: import.meta.dirname,
      cargoManifest: `${import.meta.dirname}/src-tauri/Cargo.toml`,
    }),
    errorReportsPlugin({ version }),
  ],
  server: {
    port: DEV_SERVER_PORT,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  worker: { format: "es" },
});
