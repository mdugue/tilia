import { detectVideoCodec, importMedia } from "@urahn/core";
import type { MediaImport, MediaServices } from "@urahn/core";

import { EMPTY_IMPORT, splitSupported } from "./logic";
import type { ImportSummary } from "./logic";

/**
 * Stores each file once under its SHA-256. Identical bytes that are already
 * in the project are counted as duplicates instead of being added again.
 */
export const importFiles = async (
  services: MediaServices,
  files: readonly MediaImport[]
): Promise<ImportSummary> => {
  const summary = { ...EMPTY_IMPORT };
  const hevcIds: string[] = [];
  for (const file of files) {
    try {
      const result = await importMedia(services, file);
      if (result.deduplicated) {
        summary.duplicates += 1;
      } else {
        summary.imported += 1;
        summary.lastId = result.mediaId;
        if (detectVideoCodec(file.bytes) === "hevc") {
          hevcIds.push(result.mediaId);
        }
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
