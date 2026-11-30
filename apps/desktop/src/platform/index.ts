import type { TiliaPlatform } from "@tilia/core";

import { createArchiveAdapter } from "./archive";
import type { DesktopDeps } from "./deps";
import { createProjectManager } from "./projects";
import { createTauriDeps } from "./tauri";
import { createThumbnail } from "./thumbnail";

/**
 * The Tauri implementation of the platform ports. Construction is synchronous
 * and touches no Tauri API; the first method call does.
 */
export const createDesktopPlatform = (
  deps: DesktopDeps = createTauriDeps()
): TiliaPlatform => ({
  ...createProjectManager(deps),
  derivatives: { thumbnail: createThumbnail },
  files: createArchiveAdapter(deps.dialog, deps.fs),
  kind: "desktop",
  supportsFolders: true,
});
