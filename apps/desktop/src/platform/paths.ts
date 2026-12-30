import type { MediaFileRef } from "@urahn/core";

export const PROJECT_FOLDER_SUFFIX = ".urahn";
export const DATABASE_FILE_NAME = "tree.sqlite";
export const MEDIA_DIRECTORY_NAME = "media";
export const FALLBACK_PROJECT_NAME = "Urahn";

const MAX_PROJECT_NAME_LENGTH = 80;
const SHA256_PREFIX_LENGTH = 2;

const CONTROL_CHARACTERS = /\p{Cc}/gu;
const FORBIDDEN_FILE_NAME_CHARACTERS = /[<>:"/\\|?*]/gu;
const WHITESPACE_RUN = /\s+/gu;
const TRAILING_DOTS_AND_SPACES = /[. ]+$/u;
const LEADING_DOTS = /^\.+/u;
/** Half a character, as cutting a name can leave one; no path may hold it. */
const LONE_SURROGATES = /\p{Cs}/gu;
const TRAILING_SEPARATORS = /[/\\]+$/u;
const PATH_SEPARATORS = /[/\\]/u;
const PROJECT_SUFFIX_AT_END = /\.urahn$/iu;
const WINDOWS_RESERVED_NAME = /^(?:con|prn|aux|nul|com\d|lpt\d)$/iu;
const SHA256_HEX = /^[0-9a-f]{64}$/u;
const FILE_EXTENSION = /^[a-z0-9]{1,16}$/u;
const MEDIA_FILE_NAME =
  /^(?<sha256>[0-9a-f]{64})\.(?<extension>[a-z0-9]{1,16})$/u;
const MEDIA_PREFIX_DIRECTORY = /^[0-9a-f]{2}$/u;

export const stripTrailingSeparators = (path: string): string =>
  path.replace(TRAILING_SEPARATORS, "");

/** Joins path parts with the platform separator (no normalisation of `..`). */
export const joinPath = (
  separator: string,
  first: string,
  ...rest: readonly string[]
): string => [stripTrailingSeparators(first), ...rest].join(separator);

/** Last path segment; accepts both `/` and `\` so it works on every OS. */
export const baseName = (path: string): string =>
  stripTrailingSeparators(path).split(PATH_SEPARATORS).at(-1) ?? "";

/** Everything before the last path segment. */
export const parentPath = (path: string): string => {
  const trimmed = stripTrailingSeparators(path);
  return trimmed.slice(0, trimmed.length - baseName(trimmed).length - 1);
};

/**
 * Turns a user-supplied project name into a file name that is valid on
 * Windows, macOS and Linux. The `.urahn` suffix is not part of the result.
 */
export const sanitizeProjectName = (name: string): string => {
  const cleaned = name
    .replaceAll(CONTROL_CHARACTERS, "")
    .replaceAll(FORBIDDEN_FILE_NAME_CHARACTERS, " ")
    .replaceAll(WHITESPACE_RUN, " ")
    .trim()
    .replace(PROJECT_SUFFIX_AT_END, "")
    .replace(LEADING_DOTS, "")
    .slice(0, MAX_PROJECT_NAME_LENGTH)
    .replaceAll(LONE_SURROGATES, "")
    .replace(TRAILING_DOTS_AND_SPACES, "")
    .trim();
  if (cleaned === "") {
    return FALLBACK_PROJECT_NAME;
  }
  return WINDOWS_RESERVED_NAME.test(cleaned) ? `${cleaned} project` : cleaned;
};

/**
 * Picks `<Name>.urahn`, or `<Name> 2.urahn`, `<Name> 3.urahn` … when the name
 * is taken. Comparison ignores case (default macOS and Windows volumes do).
 */
export const uniqueProjectFolderName = (
  name: string,
  existingNames: Iterable<string>
): string => {
  const base = sanitizeProjectName(name);
  const taken = new Set<string>();
  for (const existing of existingNames) {
    taken.add(existing.toLowerCase());
  }
  let candidate = `${base}${PROJECT_FOLDER_SUFFIX}`;
  let counter = 2;
  while (taken.has(candidate.toLowerCase())) {
    candidate = `${base} ${counter}${PROJECT_FOLDER_SUFFIX}`;
    counter += 1;
  }
  return candidate;
};

export const isProjectFolderName = (name: string): boolean =>
  name.length > PROJECT_FOLDER_SUFFIX.length &&
  PROJECT_SUFFIX_AT_END.test(name);

/** Display name of a project: its folder name without `.urahn`. */
export const projectNameFromFolder = (folderPath: string): string =>
  baseName(folderPath).replace(PROJECT_SUFFIX_AT_END, "");

/**
 * `media/<first 2 hex of sha256>/<sha256>.<ext>` as path segments. Throws for
 * anything that is not a plain hash and extension, so a ref can never point
 * outside the project folder.
 */
export const mediaPathSegments = (
  ref: MediaFileRef
): [directory: string, prefix: string, fileName: string] => {
  const sha256 = ref.sha256.toLowerCase();
  const extension = ref.extension.toLowerCase();
  if (!SHA256_HEX.test(sha256)) {
    throw new Error(`Invalid media hash: ${ref.sha256}`);
  }
  if (!FILE_EXTENSION.test(extension)) {
    throw new Error(`Invalid media file extension: ${ref.extension}`);
  }
  return [
    MEDIA_DIRECTORY_NAME,
    sha256.slice(0, SHA256_PREFIX_LENGTH),
    `${sha256}.${extension}`,
  ];
};

export const isMediaPrefixDirectory = (name: string): boolean =>
  MEDIA_PREFIX_DIRECTORY.test(name);

/** Inverse of `mediaPathSegments` for one file name; `null` for other files. */
export const parseMediaFileName = (fileName: string): MediaFileRef | null => {
  const groups = MEDIA_FILE_NAME.exec(fileName)?.groups;
  const sha256 = groups?.sha256;
  const extension = groups?.extension;
  if (sha256 === undefined || extension === undefined) {
    return null;
  }
  return { extension, sha256 };
};

/** File extension without the dot, lower-cased; `""` when there is none. */
export const extensionOf = (fileName: string): string => {
  const name = baseName(fileName);
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
};
