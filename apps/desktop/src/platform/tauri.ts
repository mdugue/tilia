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
  rename,
  stat,
  writeFile,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { shellText } from "@urahn/ui";

import type { DesktopDeps } from "./deps";

/** The real Tauri bindings behind `DesktopDeps`. */
export const createTauriDeps = (): DesktopDeps => ({
  dialog: { open, save },
  text: shellText,
  fs: {
    exists,
    mkdir,
    readDir,
    readFile,
    readTextFile,
    remove,
    rename,
    stat,
    writeFile,
    writeTextFile,
  },
  invoke,
  path: { appConfigDir, documentDir, separator: sep },
});
