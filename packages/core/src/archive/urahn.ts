import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { Zippable } from "fflate";

import { latestMigrationId } from "../db/migrate";
import { mediaPath, parseMediaPath, sha256Hex } from "../media/service";
import type {
  DatabaseAdapter,
  MediaFileRef,
  MediaStoreAdapter,
  OpenProject,
  UrahnPlatform,
} from "../ports";

export const URAHN_ARCHIVE_EXTENSION = "urahn";
export const URAHN_ARCHIVE_MIME = "application/vnd.urahn.project+zip";
export const MANIFEST_FILE = "urahn-manifest.json";
export const DATABASE_FILE = "tree.sqlite";
const FORMAT = "tilia-project";
const FORMAT_VERSION = 1;
const SQLITE_MAGIC = "SQLite format 3\u0000";
const DEFLATE_LEVEL = 6;
const STORE_LEVEL = 0;

export interface UrahnManifestMedia {
  path: string;
  sha256: string;
  byteSize: number;
}

export interface UrahnManifest {
  format: typeof FORMAT;
  formatVersion: number;
  /** Project name as shown to the user. */
  name: string;
  /** ISO 8601 timestamp of the export. */
  exportedAt: string;
  /** Newest migration applied to `tree.sqlite`. */
  schemaVersion: string;
  database: { path: string; sha256: string; byteSize: number };
  media: UrahnManifestMedia[];
}

export class UrahnArchiveError extends Error {
  override name = "UrahnArchiveError";
}

export interface UrahnArchiveSource {
  name: string;
  db: Pick<DatabaseAdapter, "exportBytes">;
  media: Pick<MediaStoreAdapter, "list" | "get">;
  /** Injectable clock for reproducible tests. */
  now?: () => Date;
}

/**
 * Packs a project into a `.urahn` archive: a ZIP with the manifest, the
 * complete SQLite database and every media file. The transfer is lossless
 * because the database travels as-is, not as an export format.
 */
export const exportUrahnArchive = async (
  source: UrahnArchiveSource
): Promise<Uint8Array> => {
  const sqlite = await source.db.exportBytes();
  const entries: Zippable = {};
  const media: UrahnManifestMedia[] = [];
  const refs = await source.media.list();
  for (const ref of refs.toSorted((a, b) => a.sha256.localeCompare(b.sha256))) {
    const bytes = await source.media.get(ref);
    if (bytes) {
      const path = mediaPath(ref);
      // Photos and scans are already compressed: store them as they are.
      entries[path] = [bytes, { level: STORE_LEVEL }];
      media.push({ byteSize: bytes.byteLength, path, sha256: ref.sha256 });
    }
  }
  const manifest: UrahnManifest = {
    database: {
      byteSize: sqlite.byteLength,
      path: DATABASE_FILE,
      sha256: await sha256Hex(sqlite),
    },
    exportedAt: (source.now?.() ?? new Date()).toISOString(),
    format: FORMAT,
    formatVersion: FORMAT_VERSION,
    media,
    name: source.name,
    schemaVersion: latestMigrationId(),
  };
  return zipSync({
    [MANIFEST_FILE]: strToU8(JSON.stringify(manifest, null, 2)),
    [DATABASE_FILE]: [sqlite, { level: DEFLATE_LEVEL }],
    ...entries,
  });
};

export interface UrahnArchiveContents {
  manifest: UrahnManifest;
  sqlite: Uint8Array;
  media: { ref: MediaFileRef; bytes: Uint8Array }[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const parseManifest = (raw: Uint8Array | undefined): UrahnManifest => {
  if (!raw) {
    throw new UrahnArchiveError(
      `Not an Urahn archive: ${MANIFEST_FILE} is missing`
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(strFromU8(raw));
  } catch {
    throw new UrahnArchiveError(`${MANIFEST_FILE} is not valid JSON`);
  }
  if (!isRecord(parsed) || parsed.format !== FORMAT) {
    throw new UrahnArchiveError(`${MANIFEST_FILE} has an unknown format`);
  }
  if (
    typeof parsed.formatVersion !== "number" ||
    parsed.formatVersion > FORMAT_VERSION
  ) {
    throw new UrahnArchiveError(
      "This archive was written by a newer version of Urahn"
    );
  }
  if (!isRecord(parsed.database) || !Array.isArray(parsed.media)) {
    throw new UrahnArchiveError(`${MANIFEST_FILE} is incomplete`);
  }
  // SAFETY: format, version and the structural fields were checked above.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- validated just above
  return parsed as unknown as UrahnManifest;
};

const startsWithSqliteMagic = (bytes: Uint8Array): boolean =>
  strFromU8(bytes.subarray(0, SQLITE_MAGIC.length), true) === SQLITE_MAGIC;

/** Unpacks and verifies a `.urahn` archive (checksums included). */
export const readUrahnArchive = async (
  archive: Uint8Array
): Promise<UrahnArchiveContents> => {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(archive);
  } catch {
    throw new UrahnArchiveError("The file is not a readable ZIP archive");
  }
  const manifest = parseManifest(files[MANIFEST_FILE]);
  const sqlite = files[manifest.database.path];
  if (!sqlite || !startsWithSqliteMagic(sqlite)) {
    throw new UrahnArchiveError("The archive contains no valid tree database");
  }
  if ((await sha256Hex(sqlite)) !== manifest.database.sha256) {
    throw new UrahnArchiveError("The tree database is corrupted (checksum)");
  }
  const media: UrahnArchiveContents["media"] = [];
  for (const entry of manifest.media) {
    const ref = parseMediaPath(entry.path);
    const bytes = files[entry.path];
    if (!ref || !bytes) {
      throw new UrahnArchiveError(`Media file is missing: ${entry.path}`);
    }
    if ((await sha256Hex(bytes)) !== ref.sha256) {
      throw new UrahnArchiveError(`Media file is corrupted: ${entry.path}`);
    }
    media.push({ bytes, ref });
  }
  return { manifest, media, sqlite };
};

/** Imports an archive as a new project on the given platform. */
export const importUrahnArchive = async (
  platform: Pick<UrahnPlatform, "importProject">,
  archive: Uint8Array,
  name?: string
): Promise<OpenProject> => {
  const contents = await readUrahnArchive(archive);
  const project = await platform.importProject(
    name ?? contents.manifest.name,
    contents.sqlite
  );
  for (const { ref, bytes } of contents.media) {
    await project.media.put(ref, bytes);
  }
  return project;
};
