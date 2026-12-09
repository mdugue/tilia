import type { SystemItem } from "@urahn/ui";

import type { FsApi } from "./deps";
import { baseName, isProjectFolderName } from "./paths";
import type { ProjectManager } from "./projects";

/**
 * Turns a path the system handed the app (a double-click in Finder or
 * Explorer, "Open with", a file dropped on the app icon) into what the app
 * opens: a project folder as it is, any other file as its bytes, which the
 * app imports as a new project. `null` when there is nothing to open.
 */
export const createSystemOpener =
  (fs: FsApi, projects: Pick<ProjectManager, "adoptFolder">) =>
  async (path: string): Promise<SystemItem | null> => {
    if (isProjectFolderName(baseName(path))) {
      const ref = await projects.adoptFolder(path);
      return ref ? { kind: "project", ref } : null;
    }
    // The shell let the file in when it took it (`opened.rs`).
    return {
      file: { bytes: await fs.readFile(path), name: baseName(path) },
      kind: "file",
    };
  };
