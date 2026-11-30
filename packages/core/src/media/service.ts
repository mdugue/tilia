import { and, eq, isNull } from "drizzle-orm";

import { dateToColumns } from "../dates";
import type { HistoricalDate } from "../dates";
import type {
  MediaDerivativeAdapter,
  MediaFileRef,
  MediaStoreAdapter,
} from "../ports";
import { mediaItems } from "../schema";
import type { TreeStore } from "../store/store";
import { extensionOf, resolveMimeType, stripExtension } from "./formats";

// Kept here for the modules that import them from the service.
export { extensionOf, mimeTypeOf } from "./formats";

const HEX_RADIX = 16;
const BYTE_HEX_WIDTH = 2;
const PREFIX_LENGTH = 2;

export const sha256Hex = async (bytes: Uint8Array): Promise<string> => {
  // Copy into a plain ArrayBuffer: WebCrypto rejects SharedArrayBuffer views.
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(bytes));
  let hex = "";
  for (const byte of new Uint8Array(digest)) {
    hex += byte.toString(HEX_RADIX).padStart(BYTE_HEX_WIDTH, "0");
  }
  return hex;
};

/** Relative path inside a project: `media/ab/abcdef….jpg`. */
export const mediaPath = (ref: MediaFileRef): string =>
  `media/${ref.sha256.slice(0, PREFIX_LENGTH)}/${ref.sha256}.${ref.extension}`;

const MEDIA_PATH =
  /^media\/[0-9a-f]{2}\/(?<sha256>[0-9a-f]{64})\.(?<extension>[a-z0-9]{1,8})$/u;

export const parseMediaPath = (path: string): MediaFileRef | null => {
  const { sha256, extension } = MEDIA_PATH.exec(path)?.groups ?? {};
  return sha256 && extension ? { extension, sha256 } : null;
};

export interface MediaServices {
  store: TreeStore;
  files: MediaStoreAdapter;
  /** Optional: without it, items are stored without a thumbnail. */
  derivatives?: MediaDerivativeAdapter;
}

export interface MediaImport {
  name: string;
  bytes: Uint8Array;
  mimeType?: string;
  title?: string | null;
  description?: string | null;
  date?: HistoricalDate | null;
}

export interface MediaImportResult {
  mediaId: string;
  sha256: string;
  /** True when identical bytes were already in the project. */
  deduplicated: boolean;
}

/**
 * Adds a file to the project: hashes it, stores the bytes once under their
 * SHA-256, embeds a thumbnail and creates the catalogue row.
 */
export const importMedia = async (
  services: MediaServices,
  file: MediaImport
): Promise<MediaImportResult> => {
  const { store, files, derivatives } = services;
  const sha256 = await sha256Hex(file.bytes);
  const [existing] = await store.db
    .select({ id: mediaItems.id })
    .from(mediaItems)
    .where(and(eq(mediaItems.sha256, sha256), isNull(mediaItems.deletedAt)))
    .limit(1);
  if (existing) {
    return { deduplicated: true, mediaId: existing.id, sha256 };
  }
  const extension = extensionOf(file.name);
  const mimeType = resolveMimeType(file.name, file.mimeType);
  const ref = { extension, sha256 };
  if (!(await files.has(ref))) {
    await files.put(ref, file.bytes);
  }
  const thumbnail = await derivatives?.thumbnail(file.bytes, mimeType);
  const mediaId = await store.write((tx) =>
    tx.insert(mediaItems, {
      byteSize: file.bytes.byteLength,
      description: file.description,
      fileExtension: extension,
      height: thumbnail?.height,
      mimeType,
      originalName: file.name,
      sha256,
      thumbnailDataUrl: thumbnail?.dataUrl,
      title: file.title ?? stripExtension(file.name),
      width: thumbnail?.width,
      ...dateToColumns(file.date ?? null),
    })
  );
  return { deduplicated: false, mediaId, sha256 };
};

/** Loads the original bytes of a catalogued media item. */
export const readMedia = async (
  services: Pick<MediaServices, "store" | "files">,
  mediaId: string
): Promise<{ bytes: Uint8Array; mimeType: string; name: string } | null> => {
  const [item] = await services.store.db
    .select()
    .from(mediaItems)
    .where(eq(mediaItems.id, mediaId))
    .limit(1);
  if (!item) {
    return null;
  }
  const bytes = await services.files.get({
    extension: item.fileExtension,
    sha256: item.sha256,
  });
  return bytes
    ? {
        bytes,
        mimeType: item.mimeType,
        name: item.originalName ?? `${item.sha256}.${item.fileExtension}`,
      }
    : null;
};

/**
 * Removes stored files no catalogue row refers to any more (not even a
 * soft-deleted one, so undo keeps working). Returns the number removed.
 */
export const pruneOrphanMedia = async (
  services: Pick<MediaServices, "store" | "files">
): Promise<number> => {
  const rows = await services.store.db
    .select({ sha256: mediaItems.sha256 })
    .from(mediaItems);
  const known = new Set(rows.map((row) => row.sha256));
  let removed = 0;
  for (const ref of await services.files.list()) {
    if (!known.has(ref.sha256)) {
      await services.files.delete(ref);
      removed += 1;
    }
  }
  return removed;
};
