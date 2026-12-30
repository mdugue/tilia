import tailwindcss from "@tailwindcss/vite";
import { buildInfoDefine } from "@urahn/ui/build-info";
import { errorReportsPlugin, releaseName } from "@urahn/ui/error-reports";
import { licensesPlugin } from "@urahn/ui/licenses";
import { outdatedPlugin } from "@urahn/ui/outdated";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

import { version } from "../../package.json" with { type: "json" };

// No cross-origin isolation: the `opfs-sahpool` VFS does not need it, and
// `Cross-Origin-Embedder-Policy` would keep the tutorial videos out of their
// frame (see docs/adr/004-worker-opfs.md).
const HOSTING_HEADERS = {
  "Cross-Origin-Opener-Policy": "same-origin",
};

// `--urahn-surface` (light) of packages/ui/src/styles.css: the window chrome
// continues the sidebar. index.html adds the dark value per colour scheme.
const THEME_COLOR = "#f6f5f2";
const BACKGROUND_COLOR = "#f6f5f2";
const PRECACHE_LIMIT_BYTES = 8_000_000;
const DEV_PORT = 5173;
// The web app is published with every change, so a version alone does not
// say which build an error report (D-67) is about: the hosting adds the commit.
const build = { commit: process.env.VERCEL_GIT_COMMIT_SHA, version };

export default defineConfig({
  build: { target: "es2023" },
  define: {
    ...buildInfoDefine(build),
    "import.meta.env.VITE_URAHN_RELEASE": JSON.stringify(releaseName(build)),
  },
  optimizeDeps: { exclude: ["@sqlite.org/sqlite-wasm"] },
  plugins: [
    react(),
    tailwindcss(),
    outdatedPlugin({ kind: "web" }),
    licensesPlugin({ appFolder: import.meta.dirname }),
    errorReportsPlugin(build),
    VitePWA({
      includeAssets: ["favicon.ico", "favicon.svg", "apple-touch-icon.png"],
      manifest: {
        background_color: BACKGROUND_COLOR,
        description:
          "Familienforschung, die bei dir bleibt. Lokal und offline.",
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
            purpose: "monochrome",
            sizes: "512x512",
            src: "icon-monochrome-512.png",
            type: "image/png",
          },
        ],
        id: "/",
        lang: "de",
        name: "Urahn",
        orientation: "any",
        scope: "/",
        short_name: "Urahn",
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
          "**/paper-*.webp",
        ],
        maximumFileSizeToCacheInBytes: PRECACHE_LIMIT_BYTES,
        navigateFallback: "index.html",
        // The place directory (4 MB) is only for those who complete places:
        // it is kept from its first use on, not loaded with the shell.
        runtimeCaching: [
          {
            handler: "CacheFirst",
            options: {
              cacheName: "places",
              expiration: { maxEntries: 1 },
            },
            urlPattern: /\/assets\/gazetteer-[^/]+\.bin$/u,
          },
        ],
      },
    }),
  ],
  preview: { headers: HOSTING_HEADERS, port: 4173 },
  server: { headers: HOSTING_HEADERS, port: DEV_PORT, strictPort: true },
  worker: { format: "es" },
});
