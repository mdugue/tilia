import type { ArchiveAdapter, PickedFile } from "@urahn/core";

import type { DesktopText, DialogApi, DialogFilter, FsApi } from "./deps";
import { baseName, extensionOf } from "./paths";

const LEADING_DOT = /^\./u;

const KINDS = {
  gdz: "kindGedzip",
  ged: "kindGedcom",
  urahn: "kindProject",
} as const;

const isKnown = (extension: string): extension is keyof typeof KINDS =>
  Object.hasOwn(KINDS, extension);

/** What the file dialog calls the files it offers (Windows shows this). */
const kindName = (bare: readonly string[], text: DesktopText): string => {
  const [only] = bare;
  if (bare.length === 1 && only !== undefined && isKnown(only)) {
    return text(KINDS[only]);
  }
  return bare.every(isKnown) ? text("kindTree") : bare.join(", ");
};

/** Dialog filters want bare extensions (`"ged"`, not `".ged"`). */
export const toDialogFilters = (
  extensions: readonly string[],
  text: DesktopText
): DialogFilter[] | undefined => {
  const bare = extensions
    .map((extension) => extension.replace(LEADING_DOT, "").toLowerCase())
    .filter((extension) => extension !== "");
  if (bare.length === 0) {
    return undefined;
  }
  return [{ extensions: bare, name: kindName(bare, text) }];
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
  fs: FsApi,
  text: DesktopText
): ArchiveAdapter => ({
  pickFile: async ({ extensions, multiple }) => {
    const selection = await dialog.open({
      directory: false,
      filters: toDialogFilters(extensions, text),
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
      filters: toDialogFilters([extensionOf(name)], text),
    });
    if (path === null) {
      return false;
    }
    await fs.writeFile(path, bytes);
    return true;
  },
});
