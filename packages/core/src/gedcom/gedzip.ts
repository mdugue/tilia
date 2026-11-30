import { unzipSync, zipSync } from "fflate";
import type { Zippable } from "fflate";

import { originalMedia } from "../media/playback";
import type { MediaStoreAdapter } from "../ports";
import type { TreeSnapshot } from "../snapshot/types";
import type { GedcomExportOptions } from "./export/context.ts";
import { exportGedcom } from "./export/index.ts";
import { mediaFilePath } from "./export/records.ts";
import { importGedcom } from "./import/index.ts";
import type {
  GedcomImportOptions,
  GedcomImportReport,
} from "./import/index.ts";
import type { ImportServices } from "./import/media-files.ts";
import type { GedcomVersion } from "./syntax/index.ts";

/** Name of the dataset inside a GEDZIP archive (GEDCOM 7 specification). */
export const GEDZIP_DATASET = "gedcom.ged";

const ZIP_MAGIC = [0x50, 0x4b, 0x03, 0x04] as const;
const GEDCOM_FILE = /\.ged$/iu;
const DEFLATE_LEVEL = 6;
const STORE_LEVEL = 0;

/** True when the bytes start with the ZIP local file header "PK\x03\x04". */
export const isGedzip = (bytes: Uint8Array): boolean =>
  ZIP_MAGIC.every((byte, index) => bytes[index] === byte);

const datasetName = (names: readonly string[]): string | undefined =>
  names.find((name) => name.toLowerCase() === GEDZIP_DATASET) ??
  names.find((name) => GEDCOM_FILE.test(name));

/**
 * Imports a GEDZIP archive: `gedcom.ged` (or the first `*.ged`) is the
 * dataset, every other entry is offered to it as a media file.
 */
export const importGedzip = async (
  services: ImportServices,
  zipBytes: Uint8Array,
  options: GedcomImportOptions = {}
): Promise<GedcomImportReport> => {
  const entries = unzipSync(zipBytes);
  const names = Object.keys(entries).filter((name) => !name.endsWith("/"));
  const dataset = datasetName(names);
  const bytes = dataset === undefined ? undefined : entries[dataset];
  if (!bytes) {
    throw new Error("The archive contains no GEDCOM file (gedcom.ged)");
  }
  const mediaFiles = new Map(options.mediaFiles);
  for (const name of names) {
    const entry = entries[name];
    if (name !== dataset && entry) {
      mediaFiles.set(name, entry);
    }
  }
  return await importGedcom(services, bytes, { ...options, mediaFiles });
};

export interface GedzipExportInput {
  snapshot: TreeSnapshot;
  files: Pick<MediaStoreAdapter, "get">;
  /** GEDCOM 7.0 unless stated otherwise. */
  options?: Omit<GedcomExportOptions, "version"> & { version?: GedcomVersion };
}

/**
 * Packs a tree as GEDZIP: `gedcom.ged` plus every media file at the path
 * its FILE structure names.
 */
export const exportGedzip = async (
  input: GedzipExportInput
): Promise<Uint8Array> => {
  const { files, snapshot } = input;
  const options: GedcomExportOptions = { version: "7.0", ...input.options };
  const exported = exportGedcom(snapshot, options);
  const mtime = options.now?.() ?? new Date();
  const archive: Zippable = {
    [GEDZIP_DATASET]: [exported.bytes, { level: DEFLATE_LEVEL, mtime }],
  };
  // Derivatives (playback copies) are not part of the exchange.
  for (const item of originalMedia(snapshot.media.values())) {
    const path = mediaFilePath(options, item);
    const bytes = await files.get({
      extension: item.fileExtension,
      sha256: item.sha256,
    });
    if (bytes) {
      archive[path] = [bytes, { level: STORE_LEVEL, mtime }];
    }
  }
  return zipSync(archive);
};
