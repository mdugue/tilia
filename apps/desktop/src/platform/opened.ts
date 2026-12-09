import { KnownProblemError } from "@urahn/core";
import type { SystemItem } from "@urahn/ui";

import type { OpenedPath } from "../native/opened";
import type { FsApi } from "./deps";
import { baseName } from "./paths";
import type { ProjectManager } from "./projects";

/**
 * Turns a path the system handed the app (a double-click in Finder or
 * Explorer, "Open with", a file dropped on the app icon) into what the app
 * opens: a project folder as it is, any other file (a `.urahn` file too)
 * as its bytes, which the app imports as a new project.
 */
export const createSystemOpener =
  (fs: FsApi, projects: Pick<ProjectManager, "adoptFolder">) =>
  async ({ folder, path }: OpenedPath): Promise<SystemItem> => {
    if (!folder) {
      // The shell let the file in when it took it (`opened.rs`).
      return {
        file: { bytes: await fs.readFile(path), name: baseName(path) },
        kind: "file",
      };
    }
    const ref = await projects.adoptFolder(path);
    if (!ref) {
      throw new KnownProblemError("not-project", {
        params: { folder: baseName(path) },
      });
    }
    return { kind: "project", ref };
  };
