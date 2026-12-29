import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import type { Unzipped, UnzipOptions, Zippable } from "fflate";

import { latestMigrationId } from "../db/migrate";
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
import { META_KEYS } from "../store/meta-keys";
import { openTreeStore } from "../store/store";
import { sharingPruneStatements } from "./sharing";

export const URAHN_ARCHIVE_EXTENSION = "urahn";
export const URAHN_ARCHIVE_MIME = "application/vnd.urahn.project+zip";
export const MANIFEST_FILE = "urahn-manifest.json";
export const DATABASE_FILE = "tree.sqlite";
/** A persisted name: it keeps "tilia" for good (packages/ui/AGENTS.md). */
const FORMAT = "tilia-project";
const FORMAT_VERSION = 2;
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
  /** `tree_meta.tree_id`, the same in every copy; absent in format 1. */
  treeId?: string | null;
  /** The newest `change_steps.id`; null for a tree nobody changed yet. */
  stateId?: string | null;
  /** True for a copy to pass on (`UrahnArchiveSource.sharingCopies`). */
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
   * Where a copy to pass on is cleaned: given, the archive leaves out what
   * was deleted, the change history and unused media. Without it the
   * archive is the project as it is, for a backup.
   */
  sharingCopies?: Pick<UrahnPlatform, "openDatabaseCopy">;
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

/** Which tree a database holds and how far it has come (see `UrahnManifest`). */
export interface TreeState {
  treeId: string | null;
  stateId: string | null;
}

/**
 * The tree and the state a database holds (see `UrahnManifest`). Step ids
 * are UUIDv7, so the newest step in effect is the greatest of them.
 */
export const treeStateOf = async (
  db: Pick<DatabaseAdapter, "query">
): Promise<TreeState> => {
  const [stateId, treeId] = await Promise.all([
    // A step undone now (an odd number of toggles) is not the state.
    firstValue(
      db,
      "SELECT max(id) FROM change_steps WHERE json_array_length(toggles) % 2 = 0"
    ),
    firstValue(db, "SELECT value FROM tree_meta WHERE key = ?", [
      META_KEYS.treeId,
    ]),
  ]);
  return { stateId, treeId };
};

/**
 * A copy that fails to close (on desktop its folder is removed then) does
 * not undo what was read from it; the app clears stale copies at start.
 */
const closeCopy = async (copy: DatabaseAdapter): Promise<void> => {
  try {
    await copy.close();
  } catch {
    // Nothing of the result depends on it.
  }
};

/**
 * The database cleaned for passing on (`sharingPruneStatements`), and the
 * media files its records still use.
 */
const sharedCopy = async (
  platform: Pick<UrahnPlatform, "openDatabaseCopy">,
  sqlite: Uint8Array
): Promise<{ sqlite: Uint8Array; used: Set<string> }> => {
  const copy = await platform.openDatabaseCopy(sqlite);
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
        mediaPath({ extension: String(extension), sha256: String(sha256) })
      )
    );
    return { sqlite: await copy.exportBytes(), used };
  } finally {
    await closeCopy(copy);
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
  const state = await treeStateOf(source.db);
  const exported = await source.db.exportBytes();
  const shared = source.sharingCopies
    ? await sharedCopy(source.sharingCopies, exported)
    : null;
  const sqlite = shared?.sqlite ?? exported;
  const entries: Zippable = {};
  const media: UrahnManifestMedia[] = [];
  const stored = await source.media.list();
  const refs = stored.filter(
    (ref) => !shared || shared.used.has(mediaPath(ref))
  );
  for (const ref of refs.toSorted((a, b) => a.sha256.localeCompare(b.sha256))) {
    const bytes = await source.media.get(ref);
    // Empty is what a write that broke off left: its checksum would make the
    // whole archive unreadable.
    if (bytes && bytes.byteLength > 0) {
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
  if (!isRecord(parsed) || parsed.format !== FORMAT) {
    throw new UrahnArchiveError(`${MANIFEST_FILE} has an unknown format`);
  }
  if (typeof parsed.formatVersion !== "number") {
    throw new UrahnArchiveError(`${MANIFEST_FILE} is incomplete`);
  }
  // A newer archive would open as if nothing were missing; it is refused
  // instead. A newer schema is refused by `migrate` when the tree opens.
  if (parsed.formatVersion > FORMAT_VERSION) {
    throw new KnownProblemError("newer-version");
  }
  if (!isRecord(parsed.database) || !Array.isArray(parsed.media)) {
    throw new UrahnArchiveError(`${MANIFEST_FILE} is incomplete`);
  }
  // SAFETY: format, version and the structural fields were checked above.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- validated just above
  return parsed as unknown as UrahnManifest;
};

const unpack = (archive: Uint8Array, options?: UnzipOptions): Unzipped => {
  try {
    return unzipSync(archive, options);
  } catch {
    throw new UrahnArchiveError("The file is not a readable ZIP archive");
  }
};

/**
 * The manifest of a `.urahn` archive alone, without unpacking the database
 * and the media: enough to tell which tree a file holds.
 */
export const readUrahnManifest = (archive: Uint8Array): UrahnManifest => {
  const files = unpack(archive, {
    filter: (file) => file.name === MANIFEST_FILE,
  });
  return parseManifest(files[MANIFEST_FILE]);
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
  const files = unpack(archive);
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

/**
 * Imports an archive as a new project on the given platform. Where its media
 * cannot all be stored, the project goes again: half of it would look whole.
 */
export const importUrahnArchive = async (
  platform: Pick<UrahnPlatform, "deleteProject" | "importProject">,
  archive: Uint8Array,
  name?: string
): Promise<OpenProject> => {
  const contents = await readUrahnArchive(archive);
  const project = await platform.importProject(
    name ?? contents.manifest.name,
    contents.sqlite
  );
  try {
    for (const { ref, bytes } of contents.media) {
      await project.media.put(ref, bytes);
    }
  } catch (error) {
    await project.db.close().catch(() => null);
    await platform.deleteProject(project.ref).catch(() => null);
    throw error;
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
    contents.media.map(({ ref, bytes }) => [mediaPath(ref), bytes])
  );
  const copy = await platform.openDatabaseCopy(contents.sqlite);
  try {
    const store = await openTreeStore(copy);
    return await exportGedzip({
      files: {
        get: async (ref) =>
          await Promise.resolve(files.get(mediaPath(ref)) ?? null),
      },
      snapshot: await store.snapshot(),
    });
  } finally {
    await closeCopy(copy);
  }
};

/**
 * How the state in a `.urahn` file of the same tree stands to the state of
 * a project here. `same`: nothing to tell apart. `older`: the project holds
 * the file's state in effect and went on from it. `newer`: the file holds
 * the project's state in effect and went on from it. `apart`: both went on
 * since they parted (a step one side took back counts), or that cannot be
 * told.
 */
export type FileStateRelation = "same" | "older" | "newer" | "apart";

/**
 * Whether a database holds a step and has it in effect. An undone step
 * keeps its row (with an odd number of toggles), so a state that was undone
 * on one side is not one that side went on from.
 */
const stepOf = async (
  db: Pick<DatabaseAdapter, "query">,
  stepId: string
): Promise<"in-effect" | "undone" | "missing"> => {
  const { rows } = await db.query({
    params: [stepId],
    sql: "SELECT json_array_length(toggles) % 2 FROM change_steps WHERE id = ?",
  });
  const [row] = rows;
  if (!row) {
    return "missing";
  }
  return Number(row[0]) === 0 ? "in-effect" : "undone";
};

/** A step as the file's database holds it; a file from before the steps holds none. */
const stepInFile = async (
  platform: Pick<UrahnPlatform, "openDatabaseCopy">,
  archive: Uint8Array,
  stepId: string
): Promise<"in-effect" | "undone" | "missing"> => {
  const contents = await readUrahnArchive(archive);
  const copy = await platform.openDatabaseCopy(contents.sqlite);
  try {
    return await stepOf(copy, stepId);
  } catch {
    return "missing";
  } finally {
    await closeCopy(copy);
  }
};

/**
 * Compares the state of a project (`local`) with the state of a `.urahn`
 * file of the same tree. Steps are never removed from `change_steps`, so a
 * state one side holds in effect was reached on the way there. The file's
 * database is opened as a copy unless the project alone can tell.
 */
export const compareWithArchive = async (
  platform: Pick<UrahnPlatform, "openDatabaseCopy">,
  local: Pick<DatabaseAdapter, "query">,
  archive: Uint8Array
): Promise<FileStateRelation> => {
  const here = await treeStateOf(local);
  const { stateId } = readUrahnManifest(archive);
  const there = stateId ?? null;
  if (there === here.stateId) {
    return "same";
  }
  const thereHere = there === null ? "in-effect" : await stepOf(local, there);
  if (thereHere === "undone") {
    // Taken back here: both went on since.
    return "apart";
  }
  const hereThere =
    here.stateId === null
      ? "in-effect"
      : await stepInFile(platform, archive, here.stateId);
  if (thereHere === "in-effect") {
    // The file's state was reached here; unless the file took back the
    // project's state since, the project went on from it.
    return hereThere === "undone" ? "apart" : "older";
  }
  return hereThere === "in-effect" ? "newer" : "apart";
};
