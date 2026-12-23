import type { UrahnPlatform } from "@urahn/core";
import { createThumbnail } from "@urahn/ui/thumbnail";

import { createArchiveAdapter } from "./archive";
import { openDatabaseCopy } from "./database";
import type { DesktopDeps } from "./deps";
import { createPlaybackDerive } from "./playback";
import { createProjectManager } from "./projects";
import type { ProjectManager } from "./projects";
import { createTauriDeps } from "./tauri";

/**
 * The Tauri implementation of the platform ports. Construction is synchronous
 * and touches no Tauri API; the first method call does.
 */
export const createDesktopPlatform = (
  deps: DesktopDeps = createTauriDeps(),
  projects: ProjectManager = createProjectManager(deps)
): UrahnPlatform => ({
  ...projects,
  derivatives: {
    derive: createPlaybackDerive(deps.invoke),
    thumbnail: createThumbnail,
  },
  files: createArchiveAdapter(deps.dialog, deps.fs, deps.text),
  kind: "desktop",
  openDatabaseCopy: async (sqlite) =>
    await openDatabaseCopy(deps.invoke, sqlite),
});
