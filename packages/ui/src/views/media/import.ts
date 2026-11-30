import { importMedia } from "@tilia/core";
import type { MediaImport, MediaServices } from "@tilia/core";

import { EMPTY_IMPORT } from "./logic";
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
  for (const file of files) {
    try {
      const result = await importMedia(services, file);
      if (result.deduplicated) {
        summary.duplicates += 1;
      } else {
        summary.imported += 1;
        summary.lastId = result.mediaId;
      }
    } catch {
      summary.failed += 1;
    }
  }
  return summary;
};

/** Reads files dropped onto the page into memory. */
export const readDroppedFiles = async (
  files: readonly File[]
): Promise<MediaImport[]> => {
  const result: MediaImport[] = [];
  for (const file of files) {
    result.push({
      bytes: new Uint8Array(await file.arrayBuffer()),
      mimeType: file.type || undefined,
      name: file.name,
    });
  }
  return result;
};
