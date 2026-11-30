const LEADING_DOT = /^\./u;

/**
 * Extensions every browser (including iOS Safari) maps to a file type. Only
 * these may go into `<input accept>`; unknown ones such as `.tilia` or `.ged`
 * would be greyed out in the iOS picker.
 */
const WELL_KNOWN_EXTENSIONS = new Set([
  "avif",
  "bmp",
  "gif",
  "heic",
  "jpeg",
  "jpg",
  "mp3",
  "mp4",
  "pdf",
  "png",
  "svg",
  "tif",
  "tiff",
  "txt",
  "webp",
  "zip",
]);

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
 * is not universally known — the selection is validated afterwards instead.
 */
export const acceptAttribute = (extensions: readonly string[]): string => {
  const normalised = extensions.map(normaliseExtension);
  const allKnown =
    normalised.length > 0 &&
    normalised.every((extension) => WELL_KNOWN_EXTENSIONS.has(extension));
  if (!allKnown) {
    return "";
  }
  return normalised.map((extension) => `.${extension}`).join(",");
};
