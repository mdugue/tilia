import type { ArchiveAdapter, PickedFile } from "@tilia/core";

import type { DialogApi, DialogFilter, FsApi } from "./deps";
import { baseName, extensionOf } from "./paths";

const LEADING_DOT = /^\./u;

/** Dialog filters want bare extensions (`"ged"`, not `".ged"`). */
export const toDialogFilters = (
  extensions: readonly string[]
): DialogFilter[] | undefined => {
  const bare = extensions
    .map((extension) => extension.replace(LEADING_DOT, "").toLowerCase())
    .filter((extension) => extension !== "");
  if (bare.length === 0) {
    return undefined;
  }
  return [{ extensions: bare, name: bare.join(", ") }];
};

const toPathList = (selection: string | string[] | null): string[] => {
  if (selection === null) {
    return [];
  }
  return typeof selection === "string" ? [selection] : selection;
};

/** Open/save files through native dialogs; cancelled dialogs change nothing. */
export const createArchiveAdapter = (
  dialog: DialogApi,
  fs: FsApi
): ArchiveAdapter => ({
  pickFile: async ({ extensions, multiple }) => {
    const selection = await dialog.open({
      directory: false,
      filters: toDialogFilters(extensions),
      multiple: multiple ?? false,
    });
    const files: PickedFile[] = [];
    for (const path of toPathList(selection)) {
      files.push({ bytes: await fs.readFile(path), name: baseName(path) });
    }
    return files;
  },
  saveFile: async ({ bytes, name }) => {
    const path = await dialog.save({
      defaultPath: name,
      filters: toDialogFilters([extensionOf(name)]),
    });
    if (path === null) {
      return false;
    }
    await fs.writeFile(path, bytes);
    return true;
  },
});
