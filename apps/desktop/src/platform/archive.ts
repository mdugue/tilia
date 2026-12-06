import { mediaKindOf, mimeTypeOf } from "@urahn/core";
import type { ArchiveAdapter, PickedFile } from "@urahn/core";

import { hostPlatform } from "../native/platform";
import type { Platform } from "../native/platform";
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

/**
 * The macOS types that stand for a whole kind of media. The Photos library
 * in the open panel (Media > Photos) offers its pictures and videos as
 * these, not by extension: a filter of extensions alone greys them out.
 * The panel takes such types beside extensions.
 */
const MACOS_KIND_TYPES = {
  audio: "public.audio",
  image: "public.image",
  video: "public.movie",
} as const;

const isMacKind = (kind: string): kind is keyof typeof MACOS_KIND_TYPES =>
  Object.hasOwn(MACOS_KIND_TYPES, kind);

const macKindTypes = (bare: readonly string[]): string[] => {
  const kinds = new Set(
    bare.map((extension) => mediaKindOf(mimeTypeOf(`file.${extension}`)))
  );
  return [...kinds].filter(isMacKind).map((kind) => MACOS_KIND_TYPES[kind]);
};

/** Dialog filters want bare extensions (`"ged"`, not `".ged"`). */
export const toDialogFilters = (
  extensions: readonly string[],
  text: DesktopText,
  platform: Platform = "linux"
): DialogFilter[] | undefined => {
  const bare = extensions
    .map((extension) => extension.replace(LEADING_DOT, "").toLowerCase())
    .filter((extension) => extension !== "");
  if (bare.length === 0) {
    return undefined;
  }
  const name = kindName(bare, text);
  if (platform === "macos") {
    return [{ extensions: [...bare, ...macKindTypes(bare)], name }];
  }
  return [{ extensions: bare, name }];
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
      filters: toDialogFilters(extensions, text, hostPlatform()),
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
