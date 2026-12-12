import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { Zippable } from "fflate";

import { isKnownMigration, latestMigrationId } from "../db/migrate";
import { exportGedzip } from "../gedcom/gedzip";
import { mediaPath, parseMediaPath, sha256Hex } from "../media/service";
import type {
  DatabaseAdapter,
  MediaFileRef,
  MediaStoreAdapter,
  OpenProject,
  UrahnPlatform,
} from "../ports";
import { KnownProblemError } from "../problem";
import { META_KEYS, openTreeStore } from "../store/store";
import { sharingPruneStatements } from "./sharing";

export const URAHN_ARCHIVE_EXTENSION = "urahn";
export const URAHN_ARCHIVE_MIME = "application/vnd.urahn.project+zip";
export const MANIFEST_FILE = "urahn-manifest.json";
export const DATABASE_FILE = "tree.sqlite";
const FORMAT = "urahn-project";
const FORMAT_VERSION = 2;
/** What the first archives called themselves; their contents are the same. */
const EARLIER_FORMAT = "tilia-project";
const SQLITE_MAGIC = "SQLite format 3\u0000";
const DEFLATE_LEVEL = 6;
const STORE_LEVEL = 0;

export interface UrahnManifestMedia {
  path: string;
  sha256: string;
  byteSize: number;
}

export interface UrahnManifest {
  format: typeof FORMAT | typeof EARLIER_FORMAT;
  formatVersion: number;
  /** Project name as shown to the user. */
  name: string;
  /** ISO 8601 timestamp of the export. */
  exportedAt: string;
  /** Newest migration applied to `tree.sqlite`. */
  schemaVersion: string;
  /**
   * The tree this file is a state of (`tree_meta.tree_id`): the same in
   * every copy of a project, however far they grew apart. Absent in
   * archives of format version 1.
   */
  treeId?: string | null;
  /**
   * The state the file holds: its newest step (`change_steps.id`, a
   * UUIDv7). Two copies whose steps both hold a state grew apart from it;
   * null for a tree nobody changed yet.
   */
  stateId?: string | null;
  /**
   * True for a copy made to be passed on: deleted records, the change
   * history and media no record uses are left out.
   */
  forSharing?: boolean;
  database: { path: string; sha256: string; byteSize: number };
  media: UrahnManifestMedia[];
}

export class UrahnArchiveError extends Error {
  override name = "UrahnArchiveError";
}

export interface UrahnArchiveSource {
  name: string;
  db: Pick<DatabaseAdapter, "exportBytes" | "query">;
  media: Pick<MediaStoreAdapter, "list" | "get">;
  /**
   * Makes a copy to be passed on (`UrahnPlatform.openDatabaseCopy`): it
   * leaves out what was deleted, the change history and unused media.
   * Without it the archive is the project as it is, for a backup.
   */
  forSharing?: Pick<UrahnPlatform, "openDatabaseCopy">;
  /** Injectable clock for reproducible tests. */
  now?: () => Date;
}

const firstValue = async (
  db: Pick<DatabaseAdapter, "query">,
  sql: string,
  params: string[] = []
): Promise<string | null> => {
  const { rows } = await db.query({ params, sql });
  const value = rows[0]?.[0];
  return typeof value === "string" ? value : null;
};

/** The tree and the state a database holds (see `UrahnManifest`). */
const stateOf = async (
  db: Pick<DatabaseAdapter, "query">
): Promise<{ treeId: string | null; stateId: string | null }> => ({
  stateId: await firstValue(
    db,
    "SELECT id FROM change_steps ORDER BY at DESC, id DESC LIMIT 1"
  ),
  treeId: await firstValue(db, "SELECT value FROM tree_meta WHERE key = ?", [
    META_KEYS.treeId,
  ]),
});

const keyOf = (ref: MediaFileRef): string => `${ref.sha256}.${ref.extension}`;

/**
 * The database cleaned for passing on (`sharingPruneStatements`), and the
 * media files its records still use.
 */
const sharedCopy = async (
  source: UrahnArchiveSource,
  platform: Pick<UrahnPlatform, "openDatabaseCopy">
): Promise<{ sqlite: Uint8Array; used: Set<string> }> => {
  const copy = await platform.openDatabaseCopy(await source.db.exportBytes());
  try {
    await copy.batch(sharingPruneStatements());
    // Outside a transaction, so it is a query; it rewrites the file
    // without the pages the removed rows lay in.
    await copy.query({ sql: "VACUUM" });
    const { rows } = await copy.query({
      sql: "SELECT DISTINCT sha256, file_extension FROM media_items",
    });
    const used = new Set(
      rows.map(([sha256, extension]) =>
        keyOf({ extension: String(extension), sha256: String(sha256) })
      )
    );
    return { sqlite: await copy.exportBytes(), used };
  } finally {
    await copy.close();
  }
};

/**
 * Packs a project into a `.urahn` archive: a ZIP with the manifest, the
 * SQLite database and the media files. As a backup the database travels
 * as it is, history and deleted records included, so nothing is lost; a
 * copy for passing on (`forSharing`) leaves those out.
 */
export const exportUrahnArchive = async (
  source: UrahnArchiveSource
): Promise<Uint8Array> => {
  const state = await stateOf(source.db);
  const shared = source.forSharing
    ? await sharedCopy(source, source.forSharing)
    : null;
  const sqlite = shared?.sqlite ?? (await source.db.exportBytes());
  const entries: Zippable = {};
  const media: UrahnManifestMedia[] = [];
  const stored = await source.media.list();
  const refs = stored.filter((ref) => !shared || shared.used.has(keyOf(ref)));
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
    forSharing: shared !== null,
    format: FORMAT,
    formatVersion: FORMAT_VERSION,
    media,
    name: source.name,
    schemaVersion: latestMigrationId(),
    stateId: state.stateId,
    treeId: state.treeId,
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
  if (
    !isRecord(parsed) ||
    (parsed.format !== FORMAT && parsed.format !== EARLIER_FORMAT)
  ) {
    throw new UrahnArchiveError(`${MANIFEST_FILE} has an unknown format`);
  }
  if (typeof parsed.formatVersion !== "number") {
    throw new UrahnArchiveError(`${MANIFEST_FILE} is incomplete`);
  }
  // A newer archive, or a tree with a migration this version does not
  // know, would open as if nothing were missing; it is refused instead.
  if (
    parsed.formatVersion > FORMAT_VERSION ||
    (typeof parsed.schemaVersion === "string" &&
      parsed.schemaVersion !== "" &&
      !isKnownMigration(parsed.schemaVersion))
  ) {
    throw new KnownProblemError("newer-version");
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

/**
 * Unpacks and verifies a `.urahn` archive (checksums included). A file of
 * a newer Urahn is a `KnownProblemError` "newer-version".
 */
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

/**
 * A `.urahn` file as a GEDZIP, so it can be merged into the open tree the
 * way any family file is (D-106). Its database is opened as a copy in
 * memory, brought up to this version's schema and written as GEDCOM 7.0
 * with its media; identities travel as `UID` (D-105), and the round trip
 * keeps everything else (ADR 003). Nothing is stored.
 */
export const urahnArchiveAsGedzip = async (
  platform: Pick<UrahnPlatform, "openDatabaseCopy">,
  archive: Uint8Array
): Promise<Uint8Array> => {
  const contents = await readUrahnArchive(archive);
  const files = new Map(
    contents.media.map(({ ref, bytes }) => [keyOf(ref), bytes])
  );
  const copy = await platform.openDatabaseCopy(contents.sqlite);
  try {
    const store = await openTreeStore(copy);
    return await exportGedzip({
      files: {
        get: async (ref) =>
          await Promise.resolve(files.get(keyOf(ref)) ?? null),
      },
      snapshot: await store.snapshot(),
    });
  } finally {
    await copy.close();
  }
};
