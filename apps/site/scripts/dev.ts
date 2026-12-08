/**
 * Serves the site at http://localhost:4174 without writing anything: pages
 * are built in memory for every request, the rest comes from `public`.
 * Started with `bun --hot`, so a change shows on reload.
 */
import path from "node:path";

import { NO_NEWS } from "../src/changes";
import type { News } from "../src/changes";
import { buildSite } from "../src/site";
import { PUBLIC, loadAssets } from "./build";
import { loadNews } from "./changes";

const PORT = 4174;
const NOT_FOUND = 404;
const HTML = { "Content-Type": "text/html; charset=utf-8" };

/**
 * Read once per start: `bun --hot` starts the module again when a file
 * changes, and the commits from GitHub need not be asked for every request.
 */
const readNews = async (): Promise<News> => {
  try {
    return await loadNews();
  } catch (error) {
    console.warn("The changes of Urahn could not be read.", error);
    return NO_NEWS;
  }
};
const news = readNews();

Bun.serve({
  fetch: async (request) => {
    const { pathname } = new URL(request.url);
    const asset = Bun.file(path.join(PUBLIC, pathname));
    if (!pathname.endsWith("/") && (await asset.exists())) {
      return new Response(asset);
    }
    const [assets, changes] = await Promise.all([loadAssets(), news]);
    const files = buildSite(assets, changes);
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
