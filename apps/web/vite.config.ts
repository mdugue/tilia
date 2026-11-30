import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Cross-origin isolation. The `opfs-sahpool` VFS does not need it, but the
// headers keep SharedArrayBuffer available (see docs/adr/004-worker-opfs.md).
const ISOLATION_HEADERS = {
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Opener-Policy": "same-origin",
};

const THEME_COLOR = "#2f6b3f";
const BACKGROUND_COLOR = "#f6f4ee";
const PRECACHE_LIMIT_BYTES = 8_000_000;
const DEV_PORT = 5173;

export default defineConfig({
  build: { target: "es2023" },
  optimizeDeps: { exclude: ["@sqlite.org/sqlite-wasm"] },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      includeAssets: ["favicon.svg", "apple-touch-icon.png"],
      manifest: {
        background_color: BACKGROUND_COLOR,
        description: "Local-first genealogy: your family tree stays with you.",
        display: "standalone",
        icons: [
          { sizes: "192x192", src: "icon-192.png", type: "image/png" },
          { sizes: "512x512", src: "icon-512.png", type: "image/png" },
          {
            purpose: "maskable",
            sizes: "512x512",
            src: "icon-maskable-512.png",
            type: "image/png",
          },
          {
            purpose: "any",
            sizes: "any",
            src: "favicon.svg",
            type: "image/svg+xml",
          },
        ],
        id: "/",
        lang: "de",
        name: "Tilia",
        orientation: "any",
        scope: "/",
        short_name: "Tilia",
        start_url: "/",
        theme_color: THEME_COLOR,
      },
      registerType: "autoUpdate",
      workbox: {
        cleanupOutdatedCaches: true,
        // The whole shell incl. the SQLite WASM binary and worker chunks, so
        // the app starts offline. Cached responses keep their COOP/COEP headers.
        // `jpg` covers the demo portraits (about 1 MB), so that a demo project
        // can be created offline with its real pictures.
        globPatterns: [
          "**/*.{js,css,html,wasm,svg,png,jpg,ico,woff2,webmanifest}",
        ],
        maximumFileSizeToCacheInBytes: PRECACHE_LIMIT_BYTES,
        navigateFallback: "index.html",
      },
    }),
  ],
  preview: { headers: ISOLATION_HEADERS, port: 4173 },
  server: { headers: ISOLATION_HEADERS, port: DEV_PORT, strictPort: true },
  worker: { format: "es" },
});
