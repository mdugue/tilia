/**
 * Serves the site at http://localhost:4174 and builds it anew for every
 * page that is opened, so a reload shows the change.
 */
import path from "node:path";

import { build } from "./build";

const PORT = 4174;
const OUT = path.join(import.meta.dir, "..", "dist");
const NOT_FOUND = 404;

const isPage = (pathname: string): boolean => pathname.endsWith("/");

Bun.serve({
  fetch: async (request) => {
    const { pathname } = new URL(request.url);
    if (isPage(pathname)) {
      await build();
    }
    const file = Bun.file(
      path.join(OUT, isPage(pathname) ? `${pathname}index.html` : pathname)
    );
    if (await file.exists()) {
      return new Response(file);
    }
    return new Response("Not found", { status: NOT_FOUND });
  },
  port: PORT,
});

console.info(`Site at http://localhost:${PORT}`);
