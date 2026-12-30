import { and, eq, inArray, isNull } from "drizzle-orm";

import { pushTo } from "../collections";
import { dateToColumns } from "../dates";
import type { HistoricalDate } from "../dates";
import type {
  MediaDerivativeAdapter,
  MediaFileRef,
  MediaStoreAdapter,
} from "../ports";
import { mediaItems } from "../schema";
import type { TreeStore } from "../store/store";
import type { InsertValues } from "../store/tx";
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

/** `sha256` of an item whose file is not in the project (yet). */
export const MISSING_FILE = "";

/**
 * Whether the bytes of an item are in the project. An import catalogues
 * the files a GEDCOM names even when they did not come along; such an item
 * has everything but its file, and `originalName` is the path it had.
 */
export const hasMediaFile = (item: { sha256: string }): boolean =>
  item.sha256 !== MISSING_FILE;

const PATH_SEPARATOR = /[\\/]/u;

/** The file name at the end of a path, whichever way its slashes go. */
export const fileNameOfPath = (path: string): string =>
  path.split(PATH_SEPARATOR).at(-1)?.trim() ?? path;

/** How many of these items are without their file. */
export const countMissingMedia = (
  items: Iterable<{ sha256: string }>
): number => {
  let count = 0;
  for (const item of items) {
    if (!hasMediaFile(item)) {
      count += 1;
    }
  }
  return count;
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
 * A file made ready for the catalogue: its bytes are stored under their
 * SHA-256, the row that names them is not written yet. Whoever writes the
 * row decides when it is stored, e.g. together with what links to it.
 */
export type StagedMedia =
  | { deduplicated: true; mediaId: string; sha256: string }
  | {
      deduplicated: false;
      sha256: string;
      row: InsertValues<typeof mediaItems>;
    };

/** Stores the bytes once and returns the columns that describe the file. */
const storeFile = async (
  services: MediaServices,
  file: MediaImport,
  sha256: string
) => {
  const { files, derivatives } = services;
  const extension = extensionOf(file.name);
  const mimeType = resolveMimeType(file.name, file.mimeType);
  const ref = { extension, sha256 };
  if (!(await files.has(ref))) {
    await files.put(ref, file.bytes);
  }
  const thumbnail = await derivatives?.thumbnail(file.bytes, mimeType);
  return {
    byteSize: file.bytes.byteLength,
    fileExtension: extension,
    height: thumbnail?.height ?? null,
    mimeType,
    originalName: file.name,
    sha256,
    thumbnailDataUrl: thumbnail?.dataUrl ?? null,
    width: thumbnail?.width ?? null,
  };
};

/** The item that has these bytes already, if the project knows them. */
const itemWithBytes = async (
  store: TreeStore,
  sha256: string
): Promise<string | null> => {
  const [existing] = await store.db
    .select({ id: mediaItems.id })
    .from(mediaItems)
    .where(and(eq(mediaItems.sha256, sha256), isNull(mediaItems.deletedAt)))
    .limit(1);
  return existing?.id ?? null;
};

/**
 * Hashes a file, stores its bytes once and embeds a thumbnail in the row
 * it returns. `known` names an item with the same bytes that is not stored
 * yet (in a draft); stored ones are found here.
 */
export const stageMedia = async (
  services: MediaServices,
  file: MediaImport,
  known?: (sha256: string) => string | null
): Promise<StagedMedia> => {
  const sha256 = await sha256Hex(file.bytes);
  const existing =
    known?.(sha256) ?? (await itemWithBytes(services.store, sha256));
  if (existing !== null) {
    return { deduplicated: true, mediaId: existing, sha256 };
  }
  return {
    deduplicated: false,
    row: {
      ...(await storeFile(services, file, sha256)),
      description: file.description,
      title: file.title ?? stripExtension(file.name),
      ...dateToColumns(file.date ?? null),
    },
    sha256,
  };
};

/**
 * Adds a file to the project at once: stores the bytes (`stageMedia`) and
 * creates the catalogue row.
 */
export const importMedia = async (
  services: MediaServices,
  file: MediaImport
): Promise<MediaImportResult> => {
  const staged = await stageMedia(services, file);
  if (staged.deduplicated) {
    return staged;
  }
  const mediaId = await services.store.write((tx) =>
    tx.insert(mediaItems, staged.row)
  );
  return { deduplicated: false, mediaId, sha256: staged.sha256 };
};

/** A Mac hands out "ü" as "u" and its dots; the file may name it as one. */
const waitingKey = (path: string): string =>
  fileNameOfPath(path).toLowerCase().normalize("NFC");

/** The items that wait for a file, by the name of that file. */
export type WaitingMedia = Map<string, string[]>;

/** The items without a file, read once for a run of files. */
export const waitingMedia = async (store: TreeStore): Promise<WaitingMedia> => {
  const rows = await store.db
    .select({ id: mediaItems.id, originalName: mediaItems.originalName })
    .from(mediaItems)
    .where(
      and(eq(mediaItems.sha256, MISSING_FILE), isNull(mediaItems.deletedAt))
    );
  const waiting: WaitingMedia = new Map();
  for (const row of rows) {
    pushTo(waiting, waitingKey(row.originalName ?? ""), row.id);
  }
  return waiting;
};

/**
 * Hands in a file an import only knew by name: when an item of `waiting`
 * waits for one of this name, it gets the bytes, waits no longer and is
 * the result. `null` when no item waits for it, or when the project has
 * these bytes already: that file is a duplicate like any other.
 */
export const supplyMissingMedia = async (
  services: MediaServices,
  file: MediaImport,
  waiting: WaitingMedia
): Promise<string | null> => {
  const ids = waiting.get(waitingKey(file.name));
  const [mediaId] = ids ?? [];
  if (mediaId === undefined) {
    return null;
  }
  const { store } = services;
  const sha256 = await sha256Hex(file.bytes);
  if ((await itemWithBytes(store, sha256)) !== null) {
    return null;
  }
  const columns = await storeFile(services, file, sha256);
  await store.write((tx) => {
    tx.update(mediaItems, mediaId, columns);
  });
  ids?.shift();
  return mediaId;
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
  if (!(item && hasMediaFile(item))) {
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
 * With `only`, just these files are looked at: what was staged for rows
 * that were never written.
 */
export const pruneOrphanMedia = async (
  services: Pick<MediaServices, "store" | "files">,
  only?: readonly MediaFileRef[]
): Promise<number> => {
  const named = services.store.db
    .select({ sha256: mediaItems.sha256 })
    .from(mediaItems);
  const rows = await (only
    ? named.where(
        inArray(
          mediaItems.sha256,
          only.map((ref) => ref.sha256)
        )
      )
    : named);
  const known = new Set(rows.map((row) => row.sha256));
  let removed = 0;
  for (const ref of only ?? (await services.files.list())) {
    if (!known.has(ref.sha256)) {
      await services.files.delete(ref);
      removed += 1;
    }
  }
  return removed;
};
