/**
 * The file formats Urahn accepts as media, in one place: extension → MIME
 * type, the coarse kind used for icons and previews, and the list the import
 * pickers offer. Archives (zip, …) are deliberately not media.
 */

export const FALLBACK_EXTENSION = "bin";
export const FALLBACK_MIME = "application/octet-stream";

const IMAGE_TYPES = {
  avif: "image/avif",
  bmp: "image/bmp",
  gif: "image/gif",
  heic: "image/heic",
  heif: "image/heif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  tif: "image/tiff",
  tiff: "image/tiff",
  webp: "image/webp",
} as const;

const VIDEO_TYPES = {
  "3gp": "video/3gpp",
  avi: "video/x-msvideo",
  m4v: "video/x-m4v",
  mkv: "video/x-matroska",
  mov: "video/quicktime",
  mp4: "video/mp4",
  mpeg: "video/mpeg",
  mpg: "video/mpeg",
  webm: "video/webm",
} as const;

const AUDIO_TYPES = {
  aac: "audio/aac",
  aif: "audio/aiff",
  aiff: "audio/aiff",
  flac: "audio/flac",
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  oga: "audio/ogg",
  ogg: "audio/ogg",
  // `.opus` files are Ogg containers; engines play them as `audio/ogg`.
  opus: "audio/ogg",
  wav: "audio/wav",
} as const;

const DOCUMENT_TYPES = {
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  md: "text/markdown",
  ods: "application/vnd.oasis.opendocument.spreadsheet",
  odt: "application/vnd.oasis.opendocument.text",
  pdf: "application/pdf",
  rtf: "application/rtf",
  txt: "text/plain",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
} as const;

const MIME_BY_EXTENSION: Readonly<Record<string, string>> = {
  ...IMAGE_TYPES,
  ...VIDEO_TYPES,
  ...AUDIO_TYPES,
  ...DOCUMENT_TYPES,
};

/** The extensions of pictures, the only files that can be a portrait. */
export const IMAGE_EXTENSIONS: readonly string[] = Object.keys(IMAGE_TYPES);

/** Every extension the import accepts: images, video, audio, documents. */
export const SUPPORTED_MEDIA_EXTENSIONS: readonly string[] = [
  ...Object.keys(IMAGE_TYPES),
  ...Object.keys(VIDEO_TYPES),
  ...Object.keys(AUDIO_TYPES),
  ...Object.keys(DOCUMENT_TYPES),
];

const EXTENSION = /\.(?<extension>[A-Za-z0-9]{1,8})$/u;

/** Lower-case extension without the dot, `bin` when there is none. */
export const extensionOf = (fileName: string): string =>
  EXTENSION.exec(fileName)?.groups?.extension?.toLowerCase() ??
  FALLBACK_EXTENSION;

/** File name without its extension (`"Taufe 1758.jpg"` → `"Taufe 1758"`). */
export const stripExtension = (fileName: string): string =>
  fileName.replace(EXTENSION, "");

export const mimeTypeOf = (fileName: string): string =>
  MIME_BY_EXTENSION[extensionOf(fileName)] ?? FALLBACK_MIME;

/** A file extension for a MIME type of the table, or `null`. */
export const extensionOfMimeType = (mimeType: string): string | null => {
  const wanted = mimeType.toLowerCase();
  for (const [extension, type] of Object.entries(MIME_BY_EXTENSION)) {
    if (type === wanted) {
      return extension;
    }
  }
  return null;
};

export const isSupportedMediaFile = (fileName: string): boolean =>
  Object.hasOwn(MIME_BY_EXTENSION, extensionOf(fileName));

const isGeneric = (mimeType: string | null | undefined): boolean =>
  !mimeType || mimeType.toLowerCase() === FALLBACK_MIME;

/**
 * The MIME type to store for a file. A specific type reported by the browser
 * wins; an empty or generic one (browsers report `""` for `.mov` or `.mkv`
 * on some systems) is replaced by the type its extension stands for.
 */
export const resolveMimeType = (
  fileName: string,
  reported?: string | null
): string => {
  if (reported && !isGeneric(reported)) {
    return reported;
  }
  return mimeTypeOf(fileName);
};

export type MediaKind = "image" | "video" | "audio" | "pdf" | "text" | "file";

const KIND_BY_PREFIX: readonly (readonly [string, MediaKind])[] = [
  ["image/", "image"],
  ["video/", "video"],
  ["audio/", "audio"],
  ["application/pdf", "pdf"],
  ["text/", "text"],
];

/**
 * Coarse kind of a media file: decides icon, thumbnail and preview. `text`
 * is plain text that can be shown as is; office documents are `file`.
 */
export const mediaKindOf = (mimeType: string): MediaKind => {
  const normalised = mimeType.toLowerCase();
  return (
    KIND_BY_PREFIX.find(([prefix]) => normalised.startsWith(prefix))?.[1] ??
    "file"
  );
};

/**
 * Thrown by a file picker when the user chose files whose type the caller
 * did not ask for; `fileNames` lets the UI name them in its own language.
 */
export class UnsupportedFileTypeError extends Error {
  override name = "UnsupportedFileTypeError";
  readonly fileNames: readonly string[];

  constructor(fileNames: readonly string[], expected: readonly string[]) {
    super(
      `Unsupported file type: ${fileNames.join(", ")} (expected ${expected.join(", ")})`
    );
    this.fileNames = fileNames;
  }
}
