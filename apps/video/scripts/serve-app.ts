// Serves the production build of the web app the way it is hosted: with the
// isolation headers SQLite in OPFS needs (as `apps/web/scripts/smoke.ts`).
// A project to start with is served where the app's e2e hook fetches it
// (`apps/web/src/e2e-hook.ts`): `/?e2e=demo` imports `/__e2e__/demo.urahn`.
import path from "node:path";

const DIST_DIR = path.join(import.meta.dir, "../../web/dist");
const ISOLATION_HEADERS = {
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Opener-Policy": "same-origin",
};
export const PROJECT_NAME = "demo";
const PROJECT_PATH = `/__e2e__/${PROJECT_NAME}.urahn`;

export const hasBuild = async (): Promise<boolean> =>
  await Bun.file(path.join(DIST_DIR, "index.html")).exists();

export const serveApp = (
  project?: Uint8Array<ArrayBuffer>
): ReturnType<typeof Bun.serve> =>
  Bun.serve({
    fetch: async (request) => {
      const { pathname } = new URL(request.url);
      if (project && pathname === PROJECT_PATH) {
        return new Response(project, {
          headers: {
            ...ISOLATION_HEADERS,
            "Content-Type": "application/octet-stream",
          },
        });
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
