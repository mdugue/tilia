import type { SystemItem } from "@urahn/ui";

import type { DesktopDeps } from "./deps";
import { baseName, DATABASE_FILE_NAME, joinPath } from "./paths";
import { createProjectManager } from "./projects";

/**
 * Turns a path the system handed the app (a double-click in Finder or
 * Explorer, "Open with", a file dropped on the app icon) into what the app
 * opens: a project folder as it is, any other file as its bytes, which the
 * app imports as a new project. `null` when there is nothing to open.
 */
export const createSystemOpener = (
  deps: DesktopDeps
): ((path: string) => Promise<SystemItem | null>) => {
  const projects = createProjectManager(deps);
  return async (path) => {
    const database = joinPath(deps.path.separator(), path, DATABASE_FILE_NAME);
    if (await deps.fs.exists(database).catch(() => false)) {
      const ref = await projects.adoptFolder(path);
      return ref ? { kind: "project", ref } : null;
    }
    // The shell let the file in when it took it (`opened.rs`).
    return {
      file: { bytes: await deps.fs.readFile(path), name: baseName(path) },
      kind: "file",
    };
  };
};
