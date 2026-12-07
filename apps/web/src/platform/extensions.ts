import { mediaKindOf, mimeTypeOf } from "@urahn/core";

const LEADING_DOT = /^\./u;

/**
 * Extensions every browser (including iOS Safari) maps to a file type. Only
 * these may go into `<input accept>`; unknown ones such as `.urahn` or `.ged`
 * would be greyed out in the iOS picker.
 */
const WELL_KNOWN_EXTENSIONS = new Set([
  "csv",
  "doc",
  "docx",
  "md",
  "ods",
  "odt",
  "pdf",
  "rtf",
  "txt",
  "xls",
  "xlsx",
  "zip",
]);

/**
 * Pictures, video and sound are asked for as a whole kind (`image/*`). The
 * macOS file dialog offers the Photos library (Media > Photos) only to a
 * page that asks for such a kind; with extensions alone, or with no filter,
 * its "Open" stays greyed out.
 */
const WHOLE_KINDS = new Set(["audio", "image", "video"]);

/** `image/*` for a picture's extension, `.pdf` for a known one, else null. */
const acceptToken = (extension: string): string | null => {
  const kind = mediaKindOf(mimeTypeOf(`file.${extension}`));
  if (WHOLE_KINDS.has(kind)) {
    return `${kind}/*`;
  }
  return WELL_KNOWN_EXTENSIONS.has(extension) ? `.${extension}` : null;
};

export const normaliseExtension = (extension: string): string =>
  extension.trim().toLowerCase().replace(LEADING_DOT, "");

/** Lower-case extension of a file name, without the dot; `""` if none. */
export const extensionOf = (fileName: string): string => {
  const dot = fileName.lastIndexOf(".");
  if (dot <= 0 || dot === fileName.length - 1) {
    return "";
  }
  return fileName.slice(dot + 1).toLowerCase();
};

/** An empty list of extensions means "anything goes". */
export const hasAllowedExtension = (
  fileName: string,
  extensions: readonly string[]
): boolean => {
  if (extensions.length === 0) {
    return true;
  }
  const allowed = new Set(extensions.map(normaliseExtension));
  return allowed.has("*") || allowed.has(extensionOf(fileName));
};

/**
 * Value for `<input accept>`, or `""` (no filter) as soon as one extension
 * is not universally known; the selection is validated afterwards either
 * way, since a kind such as `image/*` lets through more than the list.
 */
export const acceptAttribute = (extensions: readonly string[]): string => {
  const tokens = new Set<string>();
  for (const extension of extensions.map(normaliseExtension)) {
    const token = acceptToken(extension);
    if (token === null) {
      return "";
    }
    tokens.add(token);
  }
  return [...tokens].join(",");
};
