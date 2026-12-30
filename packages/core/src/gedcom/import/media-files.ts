import { inArray } from "drizzle-orm";

import { uuidv7 } from "../../ids";
import { mediaKindOf } from "../../media/formats";
import { fileNameOfPath, stageMedia } from "../../media/service";
import type { MediaDerivativeAdapter, MediaStoreAdapter } from "../../ports";
import { mediaItems } from "../../schema";
import type { TreeStore } from "../../store/store";
import type { InsertValues } from "../../store/tx";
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

export const decodeUri = (path: string): string => {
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
  fileNameOfPath(decodeUri(path));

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

interface StoredFacts {
  width: number | null;
  height: number | null;
  isPicture: boolean;
}

const loadFacts = async (
  store: TreeStore,
  ids: readonly string[]
): Promise<Map<string, StoredFacts>> => {
  const facts = new Map<string, StoredFacts>();
  for (let start = 0; start < ids.length; start += QUERY_CHUNK) {
    const rows = await store.db
      .select({
        height: mediaItems.height,
        id: mediaItems.id,
        mimeType: mediaItems.mimeType,
        width: mediaItems.width,
      })
      .from(mediaItems)
      .where(inArray(mediaItems.id, ids.slice(start, start + QUERY_CHUNK)));
    for (const row of rows) {
      facts.set(row.id, {
        height: row.height,
        isPicture: mediaKindOf(row.mimeType) === "image",
        width: row.width,
      });
    }
  }
  return facts;
};

/**
 * Stores every referenced file whose bytes came with the import (GEDZIP)
 * in the content-addressed media store. Runs before the tree is mapped, in
 * a write of its own: one for all files, since each write takes the
 * database about as long as a hundred rows do.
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
  const media = { derivatives: services.derivatives, files, store };
  /** The files that are new here, by the SHA-256 of their bytes. */
  const added = new Map<
    string,
    InsertValues<typeof mediaItems> & { id: string }
  >();
  for (const path of collectFilePaths(records)) {
    const key = mediaPathKey(path);
    const bytes = available.get(key);
    if (bytes && !resolved.has(key)) {
      const staged = await stageMedia(
        media,
        { bytes, name: baseName(path) },
        (sha256) => added.get(sha256)?.id ?? null
      );
      const mediaId = staged.deduplicated ? staged.mediaId : uuidv7();
      if (!staged.deduplicated) {
        added.set(staged.sha256, { ...staged.row, id: mediaId });
      }
      resolved.set(key, {
        height: null,
        isNew: false,
        mediaId,
        width: null,
      });
    }
  }
  if (added.size > 0) {
    await store.write((tx) => {
      for (const row of added.values()) {
        tx.insert(mediaItems, row);
      }
    });
  }
  const facts = await loadFacts(
    store,
    [...resolved.values()].map((entry) => entry.mediaId)
  );
  const newIds = new Set([...added.values()].map((row) => row.id));
  for (const entry of resolved.values()) {
    entry.isNew = newIds.has(entry.mediaId);
    const fact = facts.get(entry.mediaId);
    entry.width = fact?.width ?? null;
    entry.height = fact?.height ?? null;
    entry.isPicture = fact?.isPicture ?? false;
  }
  return resolved;
};
