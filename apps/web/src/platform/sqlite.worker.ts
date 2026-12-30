// Dedicated ES module worker: owns every SQLite connection of this tab.
// Design and rules: docs/adr/004-worker-opfs.md.
import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import type {
  Database,
  SAHPoolUtil,
  Sqlite3Static,
} from "@sqlite.org/sqlite-wasm";
import type { SqlStatement } from "@urahn/core";

import {
  errorMessage,
  isNamed,
  isRequestEnvelope,
  stackFrames,
  WorkerProblemError,
} from "./protocol";
import type { InitResult, ResponseEnvelope, WorkerRequest } from "./protocol";
import { bindOf, runQuery } from "./query";

interface Engine {
  sqlite3: Sqlite3Static;
  /** `null` in the memory fallback. */
  pool: SAHPoolUtil | null;
  result: InitResult;
}

interface Connection {
  db: Database;
  /** Whether it holds files of the pool, which cannot move meanwhile. */
  inPool: boolean;
  /** Set for memory-fallback project files: serialised back on close. */
  memoryFile: string | null;
}

/** `createSyncAccessHandle` exists in workers only and is not in lib.dom. */
interface SyncAccessHandle {
  truncate: (size: number) => void;
  getSize: () => number;
  read: (buffer: Uint8Array, options?: { at: number }) => number;
  write: (data: Uint8Array, options?: { at: number }) => number;
  flush: () => void;
  close: () => void;
}
interface SyncCapableFileHandle {
  createSyncAccessHandle: () => Promise<SyncAccessHandle>;
}

const POOL_DIRECTORY = ".tilia-sqlite";
const POOL_VFS_NAME = "tilia-sahpool";
/** Free pool slots kept for a new database plus its journal/temp files. */
const SPARE_POOL_SLOTS = 4;
const WAL_FORMAT = 2;
const ROLLBACK_FORMAT = 1;
const HEADER_WRITE_VERSION = 18;
const HEADER_READ_VERSION = 19;

const connections = new Map<number, Connection>();
/** Memory fallback: serialised project databases by virtual file name. */
const memoryFiles = new Map<string, Uint8Array>();
/** Memory fallback: the open databases, one for all tabs that show it. */
const memoryOpen = new Map<string, { db: Database; users: number }>();

const hasSyncAccess = (
  handle: FileSystemFileHandle
): handle is FileSystemFileHandle & SyncCapableFileHandle =>
  "createSyncAccessHandle" in handle;

/** How long a tab that takes the pool over waits for the old one to let go. */
const TAKEOVER_TRIES = 30;
const TAKEOVER_PAUSE_MS = 100;

const pause = async (ms: number): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<null>();
  setTimeout(() => {
    resolve(null);
  }, ms);
  await promise;
};

/** The browser's answer while another worker still holds a pool file. */
const isHeldElsewhere = (error: unknown): boolean =>
  isNamed(error, "NoModificationAllowedError") ||
  isNamed(error, "InvalidStateError");

/**
 * A tab can be a moment early for the pool: the worker of the tab that led
 * before, or of this tab before a reload, may still hold the files. Then
 * it tries again.
 */
const patiently = async <T>(
  attempt: () => Promise<T>,
  tries = TAKEOVER_TRIES
): Promise<T> => {
  try {
    return await attempt();
  } catch (error) {
    if (tries <= 1 || !isHeldElsewhere(error)) {
      throw error;
    }
    await pause(TAKEOVER_PAUSE_MS);
    return await patiently(attempt, tries - 1);
  }
};

const POOL_OPTIONS = {
  directory: POOL_DIRECTORY,
  // Otherwise a failed attempt is remembered and never tried again (an
  // option the library's types do not list yet).
  forceReinitIfPreviouslyFailed: true,
  name: POOL_VFS_NAME,
  // Without this a failed init DELETES the pool directory (all projects).
  preserveOnInitFailure: true,
};

const installPool = async (
  sqlite3: Sqlite3Static
): Promise<{ pool: SAHPoolUtil | null; reason: string }> => {
  try {
    const pool = await patiently(
      async () => await sqlite3.installOpfsSAHPoolVfs(POOL_OPTIONS)
    );
    return { pool, reason: "" };
  } catch (error) {
    return { pool: null, reason: errorMessage(error) };
  }
};

let sqlitePromise: Promise<Sqlite3Static> | null = null;
/** The SQLite module alone: enough for databases held in memory. */
const getSqlite = async (): Promise<Sqlite3Static> => {
  sqlitePromise ??= sqlite3InitModule();
  return await sqlitePromise;
};

/**
 * Whether databases may be on disk. Not in a browser that gives no storage
 * (some private windows) nor where the pool was never made.
 */
const hasPoolOnDisk = async (): Promise<boolean> => {
  let root: FileSystemDirectoryHandle;
  try {
    root = await navigator.storage.getDirectory();
  } catch {
    return false;
  }
  try {
    await root.getDirectoryHandle(POOL_DIRECTORY);
    return true;
  } catch (error) {
    return !isNamed(error, "NotFoundError");
  }
};

/**
 * The database pool. Only the tab that leads asks for it (`tab-link.ts`);
 * `takeover` says another tab held it a moment ago.
 */
const startEngine = async (takeover: boolean): Promise<Engine> => {
  const sqlite3 = await getSqlite();
  const { pool, reason } = await installPool(sqlite3);
  // The other tabs keep their projects on disk: databases in memory would
  // lose what they store from now on.
  if (takeover && !pool && (await hasPoolOnDisk())) {
    throw new Error(`The database pool could not be taken over: ${reason}`);
  }
  return {
    pool,
    result: { persistence: pool ? "opfs" : "memory", reason },
    sqlite3,
  };
};

let enginePromise: Promise<Engine> | null = null;
/** Once a takeover failed, later requests must not fall back to memory. */
let takingOver = false;
const getEngine = async (takeover = false): Promise<Engine> => {
  takingOver ||= takeover;
  enginePromise ??= startEngine(takingOver);
  let engine: Engine;
  try {
    engine = await enginePromise;
  } catch (error) {
    // A pool that could not be taken over may be free on the next request.
    enginePromise = null;
    throw error;
  }
  if (engine.pool?.isPaused()) {
    const { pool } = engine;
    await patiently(async () => await pool.unpauseVfs());
  }
  return engine;
};

const getConnection = (id: number): Connection => {
  const connection = connections.get(id);
  if (!connection) {
    throw new Error(`Database connection ${id} is not open.`);
  }
  return connection;
};

const configure = (db: Database): void => {
  db.exec("PRAGMA foreign_keys = ON; PRAGMA temp_store = MEMORY;");
};

/** In-memory databases cannot be in WAL mode; same fix as `importDb`. */
const disableWal = (bytes: Uint8Array): Uint8Array => {
  if (
    bytes[HEADER_WRITE_VERSION] !== WAL_FORMAT &&
    bytes[HEADER_READ_VERSION] !== WAL_FORMAT
  ) {
    return bytes;
  }
  const copy = new Uint8Array(bytes);
  copy[HEADER_WRITE_VERSION] = ROLLBACK_FORMAT;
  copy[HEADER_READ_VERSION] = ROLLBACK_FORMAT;
  return copy;
};

const openMemoryDatabase = (
  sqlite3: Sqlite3Static,
  bytes: Uint8Array | null
): Database => {
  const db = new sqlite3.oo1.DB(":memory:", "c");
  if (bytes && bytes.length > 0 && db.pointer !== undefined) {
    const image = disableWal(bytes);
    const pointer = sqlite3.wasm.allocFromTypedArray(image);
    const rc = sqlite3.capi.sqlite3_deserialize(
      db.pointer,
      "main",
      pointer,
      image.length,
      image.length,
      sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE |
        sqlite3.capi.SQLITE_DESERIALIZE_RESIZEABLE
    );
    db.checkRc(rc);
    // Fails early on anything that is not a SQLite database.
    db.exec("SELECT count(*) FROM sqlite_master");
  }
  return db;
};

const exportDatabase = (sqlite3: Sqlite3Static, db: Database): Uint8Array => {
  if (db.pointer === undefined) {
    throw new Error("Database is closed.");
  }
  return sqlite3.capi.sqlite3_js_db_export(db.pointer);
};

const reservePoolCapacity = async (pool: SAHPoolUtil): Promise<void> => {
  await pool.reserveMinimumCapacity(pool.getFileCount() + SPARE_POOL_SLOTS);
};

const assertFree = (id: number): void => {
  if (connections.has(id)) {
    throw new Error(`Database connection ${id} is already open.`);
  }
};

const register = (id: number, connection: Connection): void => {
  configure(connection.db);
  connections.set(id, connection);
};

const open = async (id: number, file: string): Promise<null> => {
  assertFree(id);
  const engine = await getEngine();
  if (engine.pool) {
    await reservePoolCapacity(engine.pool);
    register(id, {
      db: new engine.pool.OpfsSAHPoolDb(file),
      inPool: true,
      memoryFile: null,
    });
    return null;
  }
  const shared = memoryOpen.get(file) ?? {
    db: openMemoryDatabase(engine.sqlite3, memoryFiles.get(file) ?? null),
    users: 0,
  };
  shared.users += 1;
  memoryOpen.set(file, shared);
  register(id, { db: shared.db, inPool: false, memoryFile: file });
  return null;
};

/**
 * Lets go of the pool so that another tab can lead: closes every
 * connection to it, which the tabs then open again there. `false` where
 * that would lose something: project databases in memory. A copy stays with
 * its tab (`openCopy`).
 */
const release = async (): Promise<boolean> => {
  if (!enginePromise) {
    return true;
  }
  const { pool } = await enginePromise;
  if (!pool) {
    return false;
  }
  for (const [id, { db, inPool }] of connections) {
    if (inPool) {
      db.close();
      connections.delete(id);
    }
  }
  if (!pool.isPaused()) {
    pool.pauseVfs();
  }
  return true;
};

const importFile = async (file: string, bytes: Uint8Array): Promise<null> => {
  const engine = await getEngine();
  if (engine.pool) {
    await reservePoolCapacity(engine.pool);
    await engine.pool.importDb(file, bytes);
    return null;
  }
  // Validates the image before it is accepted.
  openMemoryDatabase(engine.sqlite3, bytes).close();
  memoryFiles.set(file, disableWal(bytes));
  return null;
};

const deleteFile = async (file: string): Promise<null> => {
  const engine = await getEngine();
  for (const connection of connections.values()) {
    if (connection.db.filename === file || connection.memoryFile === file) {
      throw new WorkerProblemError(
        "open-in-tab",
        "Close the project before deleting it."
      );
    }
  }
  if (engine.pool) {
    engine.pool.unlink(file);
    engine.pool.unlink(`${file}-journal`);
  }
  memoryFiles.delete(file);
  return null;
};

const rollback = (db: Database): void => {
  try {
    db.exec("ROLLBACK");
  } catch {
    // SQLite already rolled back (e.g. after SQLITE_FULL); nothing to undo.
  }
};

const runBatch = (db: Database, statements: readonly SqlStatement[]): null => {
  db.exec("BEGIN IMMEDIATE");
  try {
    for (const statement of statements) {
      db.exec({ bind: bindOf(statement), sql: statement.sql });
    }
    db.exec("COMMIT");
  } catch (error) {
    rollback(db);
    throw error;
  }
  return null;
};

const close = async (id: number): Promise<null> => {
  const connection = connections.get(id);
  if (!connection) {
    return null;
  }
  connections.delete(id);
  const { db, memoryFile } = connection;
  const shared = memoryFile === null ? undefined : memoryOpen.get(memoryFile);
  if (shared && memoryFile !== null) {
    shared.users -= 1;
    if (shared.users > 0) {
      return null;
    }
    memoryOpen.delete(memoryFile);
    memoryFiles.set(memoryFile, exportDatabase(await getSqlite(), db));
  }
  db.close();
  return null;
};

const openOpfsFile = async (
  path: readonly string[],
  create: boolean
): Promise<SyncAccessHandle> => {
  const fileName = path.at(-1);
  if (!fileName) {
    throw new Error("An OPFS path needs a file name.");
  }
  let directory = await navigator.storage.getDirectory();
  for (const segment of path.slice(0, -1)) {
    directory = await directory.getDirectoryHandle(segment, { create });
  }
  const fileHandle = await directory.getFileHandle(fileName, { create });
  if (!hasSyncAccess(fileHandle)) {
    throw new Error("This browser has no synchronous OPFS access.");
  }
  return await fileHandle.createSyncAccessHandle();
};

/** OPFS write for browsers without `createWritable` on the main thread. */
const writeFile = async (
  path: readonly string[],
  bytes: Uint8Array
): Promise<null> => {
  const access = await openOpfsFile(path, true);
  try {
    access.truncate(0);
    access.write(bytes, { at: 0 });
    access.flush();
  } finally {
    access.close();
  }
  return null;
};

/** OPFS read for when a main-thread `File` read fails (WebKit, see ADR). */
const readFile = async (path: readonly string[]): Promise<Uint8Array> => {
  const access = await openOpfsFile(path, false);
  try {
    const bytes = new Uint8Array(access.getSize());
    access.read(bytes, { at: 0 });
    return bytes;
  } finally {
    access.close();
  }
};

const exportBytes = async (id: number): Promise<Uint8Array> =>
  exportDatabase(await getSqlite(), getConnection(id).db);

/**
 * A database in memory from raw bytes that belongs to no project file:
 * closing it lets it go (`UrahnPlatform.openDatabaseCopy`).
 */
const openCopy = async (id: number, bytes: Uint8Array): Promise<null> => {
  assertFree(id);
  register(id, {
    db: openMemoryDatabase(await getSqlite(), bytes),
    inPool: false,
    memoryFile: null,
  });
  return null;
};

const handle = async (request: WorkerRequest): Promise<unknown> => {
  switch (request.type) {
    case "init": {
      const engine = await getEngine(request.takeover);
      return engine.result;
    }
    case "release": {
      return await release();
    }
    case "open": {
      return await open(request.db, request.file);
    }
    case "import": {
      return await importFile(request.file, request.bytes);
    }
    case "openCopy": {
      return await openCopy(request.db, request.bytes);
    }
    case "deleteFile": {
      return await deleteFile(request.file);
    }
    case "query": {
      return runQuery(getConnection(request.db).db, request.statement);
    }
    case "batch": {
      return runBatch(getConnection(request.db).db, request.statements);
    }
    case "export": {
      return await exportBytes(request.db);
    }
    case "close": {
      return await close(request.db);
    }
    case "writeFile": {
      return await writeFile(request.path, request.bytes);
    }
    case "readFile": {
      return await readFile(request.path);
    }
    default: {
      throw new Error("Unknown worker request.");
    }
  }
};

const respond = (response: ResponseEnvelope): void => {
  const transfer =
    response.ok && response.result instanceof Uint8Array
      ? [response.result.buffer]
      : [];
  globalThis.postMessage(response, { transfer });
};

// Requests are handled strictly one after another, in arrival order.
let queue: Promise<void> = Promise.resolve();

const process = async (id: number, request: WorkerRequest): Promise<void> => {
  try {
    respond({ id, ok: true, result: await handle(request) });
  } catch (error) {
    respond({
      error: errorMessage(error),
      id,
      ok: false,
      ...(error instanceof WorkerProblemError ? { code: error.code } : {}),
      // Kind and place travel along, so a report says what failed where.
      ...(error instanceof Error
        ? { frames: stackFrames(error), name: error.name }
        : {}),
    });
  }
};

globalThis.addEventListener("message", (event: MessageEvent<unknown>) => {
  const { data } = event;
  if (!isRequestEnvelope(data)) {
    return;
  }
  const previous = queue;
  queue = (async (): Promise<void> => {
    await previous;
    await process(data.id, data.request);
  })();
});
