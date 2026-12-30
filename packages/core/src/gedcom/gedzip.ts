import { unzipSync, zipSync } from "fflate";
import type { Unzipped, Zippable } from "fflate";

import { hasMediaFile } from "../media/service";
import type { MediaStoreAdapter } from "../ports";
import { KnownProblemError } from "../problem";
import type { TreeSnapshot } from "../snapshot/types";
import type { GedcomExportOptions } from "./export/context.ts";
import { exportGedcom } from "./export/index.ts";
import type { GedcomExport } from "./export/index.ts";
import { mediaFilePath } from "./export/records.ts";
import { importGedcom } from "./import/index.ts";
import type {
  GedcomImportOptions,
  GedcomImportReport,
} from "./import/index.ts";
import type { ImportServices } from "./import/media-files.ts";
import { decodeGedcomBytes } from "./syntax/decode.ts";
import type { GedcomVersion } from "./syntax/index.ts";
import { BYTE_ORDER_MARK, LINE_BREAK, parseLine } from "./syntax/parse.ts";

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

const SNIFF_BYTES = 4096;
/** Whether the first line is one the reader takes for a record. */
const startsLikeGedcom = (bytes: Uint8Array): boolean => {
  const { text } = decodeGedcomBytes(bytes.subarray(0, SNIFF_BYTES));
  const first = text
    .replace(BYTE_ORDER_MARK, "")
    .split(LINE_BREAK)
    .find((line) => line.trim() !== "");
  return first !== undefined && parseLine(first)?.level === 0;
};

const datasetOf = (zipBytes: Uint8Array): Uint8Array | undefined => {
  try {
    // Only what can be the dataset is unpacked, never the pictures.
    const candidates = unzipSync(zipBytes, {
      filter: (file) => GEDCOM_FILE.test(file.name),
    });
    const dataset = datasetName(Object.keys(candidates));
    return dataset === undefined ? undefined : candidates[dataset];
  } catch {
    return undefined;
  }
};

/**
 * Whether the bytes are a GEDCOM file or a GEDZIP archive with one. The
 * parser itself never refuses anything, so a picture would be imported as
 * an empty tree; this is asked before a project is made for the file.
 */
export const isGenealogyFile = (bytes: Uint8Array): boolean => {
  if (!isGedzip(bytes)) {
    return startsLikeGedcom(bytes);
  }
  const dataset = datasetOf(bytes);
  return dataset !== undefined && startsLikeGedcom(dataset);
};

const unpack = (zipBytes: Uint8Array, name = ""): Unzipped => {
  try {
    return unzipSync(zipBytes);
  } catch (error) {
    throw new KnownProblemError("unreadable-file", {
      cause: error,
      params: { name },
    });
  }
};

/**
 * The GEDCOM file of a GEDZIP archive and the other files in it: `gedcom.ged`
 * (or the first `*.ged`) is the dataset, every other entry is offered to it
 * as a media file.
 */
export const unpackGedzip = (
  zipBytes: Uint8Array,
  options: GedcomImportOptions = {}
): { bytes: Uint8Array; options: GedcomImportOptions } => {
  const entries = unpack(zipBytes, options.fileName);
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
  return { bytes, options: { ...options, mediaFiles } };
};

/** Imports a GEDZIP archive (`unpackGedzip`). */
export const importGedzip = async (
  services: ImportServices,
  zipBytes: Uint8Array,
  options: GedcomImportOptions = {}
): Promise<GedcomImportReport> => {
  const unpacked = unpackGedzip(zipBytes, options);
  return await importGedcom(services, unpacked.bytes, unpacked.options);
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
  const options: GedcomExportOptions = { version: "7.0", ...input.options };
  return await packGedzip(
    exportGedcom(input.snapshot, options),
    input.files,
    options
  );
};

/** The file `exportGedcom` wrote, with the media it names. */
export const packGedzip = async (
  exported: GedcomExport,
  files: Pick<MediaStoreAdapter, "get">,
  options: Pick<GedcomExportOptions, "mediaFileName" | "now"> = {}
): Promise<Uint8Array> => {
  const mtime = options.now?.() ?? new Date();
  const archive: Zippable = {
    [GEDZIP_DATASET]: [exported.bytes, { level: DEFLATE_LEVEL, mtime }],
  };
  for (const item of exported.media) {
    const path = mediaFilePath(options, item);
    const bytes = hasMediaFile(item)
      ? await files.get({ extension: item.fileExtension, sha256: item.sha256 })
      : null;
    if (bytes) {
      archive[path] = [bytes, { level: STORE_LEVEL, mtime }];
    }
  }
  return zipSync(archive);
};
