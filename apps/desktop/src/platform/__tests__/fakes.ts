import type { DesktopDeps, DialogApi, FsApi } from "../deps";
import { baseName, parentPath } from "../paths";

export interface FakeFs extends FsApi {
  files: Map<string, Uint8Array>;
  directories: Set<string>;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** In-memory `FsApi` with `/` as separator. */
export const createFakeFs = (): FakeFs => {
  const files = new Map<string, Uint8Array>();
  const directories = new Set<string>(["/"]);

  const requireParent = (path: string): void => {
    if (!directories.has(parentPath(path) || "/")) {
      throw new Error(`No such directory: ${parentPath(path)}`);
    }
  };

  const addDirectory = (path: string, recursive: boolean): void => {
    const parent = parentPath(path);
    if (parent !== "" && !directories.has(parent)) {
      if (!recursive) {
        throw new Error(`No such directory: ${parent}`);
      }
      addDirectory(parent, true);
    }
    directories.add(path);
  };

  const removeTree = (path: string): void => {
    for (const known of [...files.keys(), ...directories]) {
      if (known === path || known.startsWith(`${path}/`)) {
        files.delete(known);
        directories.delete(known);
      }
    }
  };

  const write = (path: string, data: Uint8Array): void => {
    requireParent(path);
    files.set(path, data);
  };

  const read = (path: string): Uint8Array => {
    const data = files.get(path);
    if (data === undefined) {
      throw new Error(`No such file: ${path}`);
    }
    return data;
  };

  return {
    directories,
    exists: async (path) =>
      await Promise.resolve(files.has(path) || directories.has(path)),
    files,
    mkdir: async (path, options) => {
      await Promise.resolve();
      if (directories.has(path) && options?.recursive !== true) {
        throw new Error(`Already exists: ${path}`);
      }
      addDirectory(path, options?.recursive === true);
    },
    readDir: async (path) => {
      await Promise.resolve();
      if (!directories.has(path)) {
        throw new Error(`No such directory: ${path}`);
      }
      const children = [...directories, ...files.keys()].filter(
        (known) => known !== path && parentPath(known) === path
      );
      return children.map((child) => ({
        isDirectory: directories.has(child),
        isFile: files.has(child),
        name: baseName(child),
      }));
    },
    readFile: async (path) => await Promise.resolve(read(path)),
    readTextFile: async (path) =>
      await Promise.resolve(decoder.decode(read(path))),
    remove: async (path, options) => {
      await Promise.resolve();
      if (directories.has(path) && options?.recursive !== true) {
        throw new Error(`Directory removal needs recursive: ${path}`);
      }
      removeTree(path);
    },
    rename: async (from, to) => {
      await Promise.resolve();
      write(to, read(from));
      files.delete(from);
    },
    stat: async (path) => {
      await Promise.resolve();
      read(path);
      return { mtime: new Date(read(path).length) };
    },
    writeFile: async (path, data) => {
      await Promise.resolve();
      write(path, data);
    },
    writeTextFile: async (path, data) => {
      await Promise.resolve();
      write(path, encoder.encode(data));
    },
  };
};

export interface InvokeCall {
  command: string;
  args: Record<string, unknown> | undefined;
}

export interface FakeDeps extends DesktopDeps {
  fs: FakeFs;
  calls: InvokeCall[];
  /** Next answers of the open and save dialogs. */
  answers: { open: string | string[] | null; save: string | null };
  dialogOptions: Parameters<DialogApi["open"] | DialogApi["save"]>[0][];
}

const stringArg = (
  args: Record<string, unknown> | undefined,
  key: string
): string => String(args?.[key]);

/**
 * Fake Tauri environment: `/home/Documents` and `/config` exist, `db_open`
 * with `create` writes an empty `tree.sqlite`, `project_allow` behaves like
 * the Rust command.
 */
export const createFakeDeps = (): FakeDeps => {
  const fs = createFakeFs();
  fs.directories.add("/home");
  fs.directories.add("/home/Documents");
  const calls: InvokeCall[] = [];
  const answers: FakeDeps["answers"] = { open: null, save: null };
  const dialogOptions: FakeDeps["dialogOptions"] = [];

  const openDatabase = (args: InvokeCall["args"]): void => {
    const path = stringArg(args, "path");
    if (fs.files.has(path)) {
      return;
    }
    if (args?.create !== true) {
      throw new Error(`unable to open database file: ${path}`);
    }
    fs.files.set(path, new Uint8Array());
  };

  const allowProject = (args: InvokeCall["args"]): void => {
    const path = stringArg(args, "path");
    if (args?.create === true) {
      fs.directories.add(path);
      return;
    }
    if (!fs.files.has(`${path}/tree.sqlite`)) {
      throw new Error(`no Urahn project found in: ${path}`);
    }
  };

  return {
    answers,
    calls,
    dialog: {
      open: async (options) => {
        dialogOptions.push(options);
        return await Promise.resolve(answers.open);
      },
      save: async (options) => {
        dialogOptions.push(options);
        return await Promise.resolve(answers.save);
      },
    },
    dialogOptions,
    fs,
    // The key itself, so tests read what was meant without a language.
    text: (key) => key,
    invoke: async (command, payload) => {
      await Promise.resolve();
      // Raw byte bodies (playback conversion) carry no named arguments.
      const args = payload instanceof Uint8Array ? undefined : payload;
      calls.push({ args, command });
      if (command === "db_open") {
        openDatabase(args);
      }
      if (command === "project_allow") {
        allowProject(args);
      }
      return null;
    },
    path: {
      appConfigDir: async () => await Promise.resolve("/config/urahn"),
      documentDir: async () => await Promise.resolve("/home/Documents"),
      separator: () => "/",
    },
  };
};
