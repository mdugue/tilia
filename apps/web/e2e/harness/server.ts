// One static server per test process: the production build of the web app
// plus the fixture archives under `/__e2e__/`, which `src/e2e-hook.ts`
// fetches before the app renders.
import path from "node:path";

import { isFixtureName, loadFixture } from "./fixtures";

const DIST_DIR = path.join(import.meta.dir, "..", "..", "dist");
const FIXTURE_ROUTE = /^\/__e2e__\/(?<name>[a-z0-9-]+)\.urahn$/u;
// Same headers as `vite preview`: the app expects cross-origin isolation.
const ISOLATION_HEADERS = {
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Opener-Policy": "same-origin",
};
const NOT_FOUND = 404;

const fixtureResponse = async (name: string): Promise<Response> => {
  if (!isFixtureName(name)) {
    return new Response("Unknown fixture", { status: NOT_FOUND });
  }
  const { archive } = await loadFixture(name);
  return new Response(archive, {
    headers: { ...ISOLATION_HEADERS, "Content-Type": "application/zip" },
  });
};

const assertBuild = async (): Promise<void> => {
  if (!(await Bun.file(path.join(DIST_DIR, "index.html")).exists())) {
    throw new Error(
      "apps/web/dist is missing. Run `bun run e2e` (it builds first) or `bun run --filter @tilia/web build`."
    );
  }
};

let origin: Promise<string> | undefined;

const start = async (): Promise<string> => {
  await assertBuild();
  const server = Bun.serve({
    fetch: async (request) => {
      const { pathname } = new URL(request.url);
      const fixture = FIXTURE_ROUTE.exec(pathname)?.groups?.name;
      if (fixture) {
        return await fixtureResponse(fixture);
      }
      const relative = path
        .normalize(decodeURIComponent(pathname))
        .replace(/^\/+/u, "");
      const candidate = Bun.file(path.join(DIST_DIR, relative || "index.html"));
      const file = (await candidate.exists())
        ? candidate
        : Bun.file(path.join(DIST_DIR, "index.html"));
      return new Response(file, { headers: ISOLATION_HEADERS });
    },
    hostname: "127.0.0.1",
    port: 0,
  });
  return `http://127.0.0.1:${server.port}`;
};

/** Origin of this process's server, started on first use. */
export const serverOrigin = async (): Promise<string> => {
  origin ??= start();
  return await origin;
};
