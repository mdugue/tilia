import {
  detectVideoCodec,
  importMedia,
  supplyMissingMedia,
  waitingMedia,
} from "@urahn/core";
import type { MediaImport, MediaServices } from "@urahn/core";

import { EMPTY_IMPORT, splitSupported } from "./logic";
import type { ImportSummary } from "./logic";

/**
 * Stores each file once under its SHA-256. Identical bytes that are already
 * in the project are counted as duplicates instead of being added again. A
 * file that an item is waiting for (an import named it, but it did not come
 * along) goes to that item.
 */
export const importFiles = async (
  services: MediaServices,
  files: readonly MediaImport[]
): Promise<ImportSummary> => {
  const summary = { ...EMPTY_IMPORT };
  const hevcIds: string[] = [];
  const waiting = await waitingMedia(services.store);
  for (const file of files) {
    try {
      const suppliedId = await supplyMissingMedia(services, file, waiting);
      const result =
        suppliedId === null ? await importMedia(services, file) : null;
      if (result?.deduplicated) {
        summary.duplicates += 1;
        continue;
      }
      if (result) {
        summary.imported += 1;
        summary.lastId = result.mediaId;
      } else {
        summary.supplied += 1;
      }
      if (detectVideoCodec(file.bytes) === "hevc") {
        hevcIds.push(result?.mediaId ?? suppliedId ?? "");
      }
    } catch {
      summary.failed += 1;
    }
  }
  return { ...summary, hevcIds };
};

export interface DroppedFiles {
  files: MediaImport[];
  /** Names of files whose type the import does not accept. */
  unsupported: string[];
  /** Supported files the browser could not read (folders, too large, …). */
  unreadable: number;
}

/** Reads the supported files dropped onto the page into memory. */
export const readDroppedFiles = async (
  dropped: readonly File[]
): Promise<DroppedFiles> => {
  const { supported, unsupported } = splitSupported(dropped);
  const files: MediaImport[] = [];
  let unreadable = 0;
  for (const file of supported) {
    try {
      files.push({
        bytes: new Uint8Array(await file.arrayBuffer()),
        mimeType: file.type || undefined,
        name: file.name,
      });
    } catch {
      unreadable += 1;
    }
  }
  return { files, unreadable, unsupported };
};
