/**
 * Serves the site at http://localhost:4174 without writing anything: pages
 * are built in memory for every request, the rest comes from `public`.
 * Started with `bun --hot`, so a change shows on reload.
 */
import path from "node:path";

import { buildSite } from "../src/site";
import { PUBLIC, loadAssets } from "./build";
import { loadNews } from "./changes";

const PORT = 4174;
const NOT_FOUND = 404;
const HTML = { "Content-Type": "text/html; charset=utf-8" };

Bun.serve({
  fetch: async (request) => {
    const { pathname } = new URL(request.url);
    const asset = Bun.file(path.join(PUBLIC, pathname));
    if (!pathname.endsWith("/") && (await asset.exists())) {
      return new Response(asset);
    }
    const files = buildSite(await loadAssets(), await loadNews());
    const wanted = pathname.endsWith("/")
      ? `${pathname.slice(1)}index.html`
      : pathname.slice(1);
    const page = files.find((file) => file.path === wanted);
    if (page) {
      return new Response(page.content, { headers: HTML });
    }
    const missing = files.find((file) => file.path === "404.html");
    return new Response(missing?.content, { headers: HTML, status: NOT_FOUND });
  },
  port: PORT,
});

console.info(`Site at http://localhost:${PORT}`);
