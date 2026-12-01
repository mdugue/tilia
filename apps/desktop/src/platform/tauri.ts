import { invoke } from "@tauri-apps/api/core";
import { appConfigDir, documentDir, sep } from "@tauri-apps/api/path";
import { open, save } from "@tauri-apps/plugin-dialog";
import {
  exists,
  mkdir,
  readDir,
  readFile,
  readTextFile,
  remove,
  stat,
  writeFile,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { shellText } from "@tilia/ui";

import type { DesktopDeps } from "./deps";

/** The real Tauri bindings behind `DesktopDeps`. */
export const createTauriDeps = (): DesktopDeps => ({
  dialog: {
    open: async (options) => await open(options),
    save: async (options) => await save(options),
  },
  text: shellText,
  fs: {
    exists: async (path) => await exists(path),
    mkdir: async (path, options) => {
      await mkdir(path, options);
    },
    readDir: async (path) => await readDir(path),
    readFile: async (path) => await readFile(path),
    readTextFile: async (path) => await readTextFile(path),
    remove: async (path, options) => {
      await remove(path, options);
    },
    stat: async (path) => await stat(path),
    writeFile: async (path, data) => {
      await writeFile(path, data);
    },
    writeTextFile: async (path, data) => {
      await writeTextFile(path, data);
    },
  },
  invoke: async (command, args, options) =>
    await invoke(command, args, options),
  path: { appConfigDir, documentDir, separator: sep },
});
