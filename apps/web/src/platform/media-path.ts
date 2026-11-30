import type { MediaFileRef } from "@tilia/core";

const SHA256_PATTERN = /^[0-9a-f]{64}$/u;
const EXTENSION_PATTERN = /^[0-9a-z]{1,10}$/u;
const FILE_NAME_PATTERN =
  /^(?<sha256>[0-9a-f]{64})\.(?<extension>[0-9a-z]{1,10})$/u;
const SHARD_PATTERN = /^[0-9a-f]{2}$/u;
const SHARD_LENGTH = 2;

export interface MediaPath {
  /** Shard directory: the first two hex digits of the hash. */
  directory: string;
  /** `<sha256>.<ext>` */
  fileName: string;
}

/**
 * Content-addressed location `media/<2 hex>/<sha256>.<ext>`. Throws on
 * anything that is not a lower-case SHA-256 and a plain extension, so a
 * crafted ref can never escape the media directory.
 */
export const mediaPath = (ref: MediaFileRef): MediaPath => {
  const sha256 = ref.sha256.toLowerCase();
  const extension = ref.extension.toLowerCase().replace(/^\./u, "");
  if (!SHA256_PATTERN.test(sha256)) {
    throw new Error(`Invalid media hash: ${ref.sha256}`);
  }
  if (!EXTENSION_PATTERN.test(extension)) {
    throw new Error(`Invalid media extension: ${ref.extension}`);
  }
  return {
    directory: sha256.slice(0, SHARD_LENGTH),
    fileName: `${sha256}.${extension}`,
  };
};

export const isShardDirectory = (name: string): boolean =>
  SHARD_PATTERN.test(name);

/** Inverse of `mediaPath`; `null` for foreign files (e.g. `.DS_Store`). */
export const parseMediaFileName = (
  directory: string,
  fileName: string
): MediaFileRef | null => {
  const groups = FILE_NAME_PATTERN.exec(fileName)?.groups;
  if (!groups || !isShardDirectory(directory)) {
    return null;
  }
  const { sha256, extension } = groups;
  if (!sha256 || !extension || !sha256.startsWith(directory)) {
    return null;
  }
  return { extension, sha256 };
};

/** OPFS path segments of a project's media directory. */
export const projectMediaSegments = (projectId: string): string[] => [
  "projects",
  projectId,
  "media",
];

/** Virtual database file name of a project inside the SAH pool. */
export const projectDatabaseFile = (projectId: string): string =>
  `/projects/${projectId}/tree.sqlite`;
