import { inArray } from "drizzle-orm";

import { importMedia } from "../../media/service";
import type { MediaDerivativeAdapter, MediaStoreAdapter } from "../../ports";
import { mediaItems } from "../../schema";
import type { TreeStore } from "../../store/store";
import type { GedcomNode } from "../syntax/index.ts";
import type { ResolvedMedia } from "./context.ts";

export interface ImportServices {
  store: TreeStore;
  files?: MediaStoreAdapter;
  derivatives?: MediaDerivativeAdapter;
}

const LEADING_DOT_SLASH = /^(?:\.?\/)+/u;
const URL_SCHEME = /^[a-z][a-z0-9+.-]*:\/\//iu;
const QUERY_CHUNK = 500;

const decodeUri = (path: string): string => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

/** Lookup key of an archive path: no "./", forward slashes, lower case. */
export const mediaPathKey = (path: string): string =>
  decodeUri(path.trim())
    .replaceAll("\\", "/")
    .replace(LEADING_DOT_SLASH, "")
    .toLowerCase();

export const isRemotePath = (path: string): boolean => URL_SCHEME.test(path);

export const baseName = (path: string): string =>
  decodeUri(path).replaceAll("\\", "/").split("/").at(-1) ?? path;

/** FILE payloads of all records but the header, in document order. */
const collectFilePaths = (records: readonly GedcomNode[]): string[] => {
  const paths = new Set<string>();
  const pending = records
    .filter((record) => record.tag !== "HEAD")
    .toReversed();
  for (let current = pending.pop(); current; current = pending.pop()) {
    if (
      current.tag === "FILE" &&
      current.value &&
      !isRemotePath(current.value)
    ) {
      paths.add(current.value);
    }
    pending.push(...current.children.toReversed());
  }
  return [...paths];
};

const loadSizes = async (
  store: TreeStore,
  ids: readonly string[]
): Promise<Map<string, { width: number | null; height: number | null }>> => {
  const sizes = new Map<
    string,
    { width: number | null; height: number | null }
  >();
  for (let start = 0; start < ids.length; start += QUERY_CHUNK) {
    const rows = await store.db
      .select({
        height: mediaItems.height,
        id: mediaItems.id,
        width: mediaItems.width,
      })
      .from(mediaItems)
      .where(inArray(mediaItems.id, ids.slice(start, start + QUERY_CHUNK)));
    for (const row of rows) {
      sizes.set(row.id, { height: row.height, width: row.width });
    }
  }
  return sizes;
};

/**
 * Stores every referenced file whose bytes came with the import (GEDZIP)
 * in the content-addressed media store. Runs before the tree is mapped,
 * because `importMedia` commits on its own.
 */
export const storeMediaFiles = async (
  services: ImportServices,
  records: readonly GedcomNode[],
  mediaFiles: ReadonlyMap<string, Uint8Array> | undefined
): Promise<Map<string, ResolvedMedia>> => {
  const resolved = new Map<string, ResolvedMedia>();
  const { files, store } = services;
  if (!(files && mediaFiles) || mediaFiles.size === 0) {
    return resolved;
  }
  const available = new Map<string, Uint8Array>();
  for (const [path, bytes] of mediaFiles) {
    available.set(mediaPathKey(path), bytes);
  }
  const seen = new Set<string>();
  for (const path of collectFilePaths(records)) {
    const key = mediaPathKey(path);
    const bytes = available.get(key);
    if (bytes && !resolved.has(key)) {
      const result = await importMedia(
        { derivatives: services.derivatives, files, store },
        { bytes, name: baseName(path) }
      );
      resolved.set(key, {
        height: null,
        isNew: !result.deduplicated && !seen.has(result.mediaId),
        mediaId: result.mediaId,
        width: null,
      });
      seen.add(result.mediaId);
    }
  }
  const sizes = await loadSizes(store, [...seen]);
  for (const entry of resolved.values()) {
    const size = sizes.get(entry.mediaId);
    entry.width = size?.width ?? null;
    entry.height = size?.height ?? null;
  }
  return resolved;
};
