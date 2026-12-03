import tailwindcss from "@tailwindcss/vite";
import { licensesPlugin } from "@tilia/ui/licenses";
import { outdatedPlugin } from "@tilia/ui/outdated";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const DEV_SERVER_PORT = 1420;

// Tauri expects a fixed port (`devUrl` in src-tauri/tauri.conf.json) and
// prints Rust errors itself, so Vite must not clear the terminal.
export default defineConfig({
  clearScreen: false,
  plugins: [
    react(),
    tailwindcss(),
    outdatedPlugin({ kind: "desktop" }),
    licensesPlugin({
      appFolder: import.meta.dirname,
      cargoManifest: `${import.meta.dirname}/src-tauri/Cargo.toml`,
    }),
  ],
  server: {
    port: DEV_SERVER_PORT,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
  },
  worker: { format: "es" },
});
