// Seeds a project for the end-to-end tests (`apps/web/e2e`, ADR 011). Loaded
// only with `?e2e=<fixture>`: before the app renders, the named `.urahn`
// archive is fetched from the test server and imported, and the app then
// opens it like any project that was open when it was last left.
import { importTiliaArchive } from "@tilia/core";

import type { WebPlatform } from "./platform";

const FIXTURE_NAME = /^[a-z0-9-]+$/u;
const FIXTURE_ROOT = "/__e2e__/";
const LAST_PROJECT_KEY = "tilia.lastProject";
const SEEDED_KEY = "tilia.e2e.seeded";

export const seedE2eProject = async (
  platform: WebPlatform,
  fixture: string
): Promise<void> => {
  if (!FIXTURE_NAME.test(fixture)) {
    return;
  }
  if (localStorage.getItem(SEEDED_KEY) !== null) {
    // A reload inside a test: keep what the test has done so far, also
    // when it has deleted the project.
    return;
  }
  await platform.ready();
  const response = await fetch(`${FIXTURE_ROOT}${fixture}.urahn`);
  const type = response.headers.get("content-type") ?? "";
  if (!response.ok || type.includes("text/html")) {
    return;
  }
  const archive = new Uint8Array(await response.arrayBuffer());
  const project = await importTiliaArchive(platform, archive);
  await project.db.close();
  localStorage.setItem(LAST_PROJECT_KEY, project.ref.id);
  localStorage.setItem(SEEDED_KEY, fixture);
};
