import { KnownProblemError } from "@urahn/core";
import type {
  DatabaseAdapter,
  OpenProject,
  ProjectRef,
  UrahnPlatform,
} from "@urahn/core";

import { openDatabase } from "./database";
import type { DesktopDeps } from "./deps";
import { createMediaStore } from "./media-store";
import {
  DATABASE_FILE_NAME,
  FALLBACK_PROJECT_NAME,
  PROJECT_FOLDER_SUFFIX,
  baseName,
  isProjectFolderName,
  joinPath,
  parentPath,
  projectNameFromFolder,
  stripTrailingSeparators,
  uniqueProjectFolderName,
} from "./paths";
import { createFolderRegistry } from "./registry";

const LIBRARY_DIRECTORY_NAME = "Urahn";
const REGISTRY_FILE_NAME = "projects.json";

export type ProjectManager = Required<
  Pick<
    UrahnPlatform,
    | "createProject"
    | "deleteProject"
    | "importProject"
    | "listProjects"
    | "openFolder"
    | "openProject"
  >
> & {
  /**
   * Takes a project folder the system handed the app (a double-click in
   * Finder): it is let in and, outside the library, remembered. `null` when
   * the folder holds no project.
   */
  adoptFolder: (folder: string) => Promise<ProjectRef | null>;
};

const byNewestFirst = (a: ProjectRef, b: ProjectRef): number =>
  (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || a.name.localeCompare(b.name);

/**
 * Projects are `<Name>.urahn/` folders (`tree.sqlite` + `media/`).
 * `ProjectRef.id` is the absolute folder path. Folders in the library
 * directory (`<Documents>/Urahn`) are found by scanning it; folders anywhere
 * else are remembered in `<app config>/projects.json`.
 */
export const createProjectManager = (deps: DesktopDeps): ProjectManager => {
  const { dialog, fs, invoke, path, text } = deps;

  const join = (first: string, ...rest: string[]): string =>
    joinPath(path.separator(), first, ...rest);

  const libraryDirectory = async (): Promise<string> =>
    join(await path.documentDir(), LIBRARY_DIRECTORY_NAME);

  const registry = createFolderRegistry(fs, async () =>
    join(await path.appConfigDir(), REGISTRY_FILE_NAME)
  );

  const isInLibrary = async (folder: string): Promise<boolean> =>
    parentPath(folder) === (await libraryDirectory());

  /** `null` when the folder is gone or holds no `tree.sqlite`. */
  const describe = async (folder: string): Promise<ProjectRef | null> => {
    try {
      const { mtime } = await fs.stat(join(folder, DATABASE_FILE_NAME));
      return {
        id: folder,
        location: "folder",
        name: projectNameFromFolder(folder),
        updatedAt: mtime?.getTime(),
      };
    } catch {
      return null;
    }
  };

  /** Asks the backend to put a folder outside the library into the fs scope. */
  const allow = async (folder: string, create: boolean): Promise<boolean> => {
    try {
      await invoke("project_allow", { create, path: folder });
      return true;
    } catch {
      return false;
    }
  };

  /** How many ports are open on a database file. */
  const openPorts = new Map<string, number>();

  /**
   * The backend holds one connection per file. A project opened while it is
   * open already (its folder picked in the dialog) shares that connection,
   * so it only closes with the last port on it.
   */
  const openShared = async (
    file: string,
    options: { create: boolean }
  ): Promise<DatabaseAdapter> => {
    const db = await openDatabase(invoke, file, options);
    openPorts.set(file, (openPorts.get(file) ?? 0) + 1);
    let closed = false;
    return {
      ...db,
      close: async () => {
        if (closed) {
          return;
        }
        closed = true;
        const others = (openPorts.get(file) ?? 1) - 1;
        if (others > 0) {
          openPorts.set(file, others);
          return;
        }
        openPorts.delete(file);
        await db.close();
      },
    };
  };

  const open = async (
    folder: string,
    options: { create: boolean }
  ): Promise<OpenProject> => {
    const db = await openShared(join(folder, DATABASE_FILE_NAME), options);
    const ref = (await describe(folder)) ?? {
      id: folder,
      location: "folder",
      name: projectNameFromFolder(folder),
    };
    return { db, media: createMediaStore(fs, path.separator(), folder), ref };
  };

  /**
   * The projects in the library. None where the system keeps the app out of
   * it (macOS asks before an app may read "Documents"): the app still has to
   * start, and projects elsewhere can be opened and made.
   */
  const libraryFolders = async (): Promise<string[]> => {
    try {
      const library = await libraryDirectory();
      if (!(await fs.exists(library))) {
        return [];
      }
      const entries = await fs.readDir(library);
      return entries
        .filter((entry) => entry.isDirectory && isProjectFolderName(entry.name))
        .map((entry) => join(library, entry.name));
    } catch {
      return [];
    }
  };

  /** Creates an empty, uniquely named `<Name>.urahn` folder in the library. */
  const createLibraryFolder = async (name: string): Promise<string> => {
    const library = await libraryDirectory();
    try {
      await fs.mkdir(library, { recursive: true });
      const entries = await fs.readDir(library);
      const folderName = uniqueProjectFolderName(
        name,
        entries.map((entry) => entry.name)
      );
      const folder = join(library, folderName);
      await fs.mkdir(folder);
      return folder;
    } catch (error) {
      // The app's own folder under "Documents": if it cannot be written,
      // the system keeps the app out (privacy settings, a protected folder).
      throw new KnownProblemError("library-denied", { cause: error });
    }
  };

  const rememberIfExternal = async (folder: string): Promise<void> => {
    if (!(await isInLibrary(folder))) {
      await registry.remember(folder);
    }
  };

  /**
   * Lets a project folder in and, outside the library, remembers it.
   * `null` when the folder holds no project. macOS hands a folder over with
   * a slash at its end; without it, it is the project the list knows.
   */
  const adoptFolder = async (
    handedOver: string
  ): Promise<ProjectRef | null> => {
    const folder = stripTrailingSeparators(handedOver);
    const isProject =
      isProjectFolderName(baseName(folder)) && (await allow(folder, false));
    if (!isProject) {
      return null;
    }
    const ref = await describe(folder);
    if (ref) {
      await rememberIfExternal(folder);
    }
    return ref;
  };

  const openExistingFolder = async (): Promise<OpenProject | null> => {
    const selection = await dialog.open({
      directory: true,
      recursive: true,
      title: text("openFolderTitle"),
    });
    if (typeof selection !== "string") {
      return null;
    }
    const ref = await adoptFolder(selection);
    if (!ref) {
      throw new KnownProblemError("not-project", {
        params: { folder: baseName(selection) },
      });
    }
    return await open(ref.id, { create: false });
  };

  /**
   * A save dialog yields name and location in one step. Choosing an existing
   * project opens it unchanged; nothing is ever overwritten.
   */
  const createFolderAnywhere = async (): Promise<OpenProject | null> => {
    const selection = await dialog.save({
      defaultPath: `${FALLBACK_PROJECT_NAME}${PROJECT_FOLDER_SUFFIX}`,
      filters: [
        { extensions: [PROJECT_FOLDER_SUFFIX.slice(1)], name: "Urahn" },
      ],
      title: text("createFolderTitle"),
    });
    if (selection === null) {
      return null;
    }
    const folder = join(
      parentPath(selection),
      uniqueProjectFolderName(baseName(selection), [])
    );
    if (!(await allow(folder, true))) {
      throw new KnownProblemError("cannot-create", { params: { folder } });
    }
    await rememberIfExternal(folder);
    return await open(folder, { create: true });
  };

  return {
    adoptFolder,

    createProject: async (name) =>
      await open(await createLibraryFolder(name), { create: true }),

    /**
     * Library projects are removed from disk. Folders elsewhere belong to the
     * user: they are only forgotten, their files stay untouched.
     */
    deleteProject: async (ref) => {
      const file = join(ref.id, DATABASE_FILE_NAME);
      openPorts.delete(file);
      await invoke("db_close", { path: file });
      if (!(await isInLibrary(ref.id))) {
        await registry.forget(ref.id);
        return;
      }
      if (isProjectFolderName(baseName(ref.id)) && (await fs.exists(ref.id))) {
        await fs.remove(ref.id, { recursive: true });
      }
    },

    importProject: async (name, sqlite) => {
      const folder = await createLibraryFolder(name);
      try {
        await fs.writeFile(join(folder, DATABASE_FILE_NAME), sqlite);
        return await open(folder, { create: false });
      } catch (error) {
        // Half a database would be listed as a project that does not open.
        await fs.remove(folder, { recursive: true }).catch(() => null);
        throw error;
      }
    },

    listProjects: async () => {
      const folders = await libraryFolders();
      for (const folder of await registry.load()) {
        if (!folders.includes(folder) && (await allow(folder, false))) {
          folders.push(folder);
        }
      }
      const refs: ProjectRef[] = [];
      for (const folder of folders) {
        const ref = await describe(folder);
        if (ref !== null) {
          refs.push(ref);
        }
      }
      return refs.toSorted(byNewestFirst);
    },

    openFolder: async (mode) =>
      mode === "open"
        ? await openExistingFolder()
        : await createFolderAnywhere(),

    openProject: async (ref) => {
      const inLibrary = await isInLibrary(ref.id);
      if (!(inLibrary || (await allow(ref.id, false)))) {
        throw new KnownProblemError("folder-missing", {
          params: { folder: ref.id },
        });
      }
      return await open(ref.id, { create: false });
    },
  };
};
