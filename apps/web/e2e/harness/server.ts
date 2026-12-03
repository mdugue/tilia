// One static server per test process: the production build of the web app
// plus the fixture archives under `/__e2e__/`, which `src/e2e-hook.ts`
// fetches before the app renders.
import { hasBuild, ISOLATION_HEADERS, serveDist } from "../../scripts/smoke";
import { isFixtureName, loadFixture } from "./fixtures";

const FIXTURE_ROUTE = /^\/__e2e__\/(?<name>[a-z0-9-]+)\.urahn$/u;

const fixtureResponse = async (
  pathname: string
): Promise<Response | undefined> => {
  const name = FIXTURE_ROUTE.exec(pathname)?.groups?.name;
  if (name === undefined || !isFixtureName(name)) {
    return undefined;
  }
  const { archive } = await loadFixture(name);
  return new Response(archive, {
    headers: { ...ISOLATION_HEADERS, "Content-Type": "application/zip" },
  });
};

let origin: Promise<string> | undefined;

const start = async (): Promise<string> => {
  if (!(await hasBuild())) {
    throw new Error(
      "apps/web/dist is missing. Run `bun run e2e` (it builds first) or `bun run --filter @urahn/web build`."
    );
  }
  return `http://127.0.0.1:${serveDist(fixtureResponse).port}`;
};

/** Origin of this process's server, started on first use. */
export const serverOrigin = async (): Promise<string> => {
  origin ??= start();
  return await origin;
};
