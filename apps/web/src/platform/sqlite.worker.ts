// Dedicated ES module worker: owns every SQLite connection of this tab.
// Design and rules: docs/adr/004-worker-opfs.md.
import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import type {
  Database,
  SAHPoolUtil,
  Sqlite3Static,
} from "@sqlite.org/sqlite-wasm";
import type { SqlResult, SqlStatement, SqlValue } from "@urahn/core";

import {
  errorMessage,
  isRequestEnvelope,
  stackFrames,
  WorkerProblemError,
} from "./protocol";
import type { InitResult, ResponseEnvelope, WorkerRequest } from "./protocol";

interface Engine {
  sqlite3: Sqlite3Static;
  /** `null` in the memory fallback. */
  pool: SAHPoolUtil | null;
  result: InitResult;
}

interface Connection {
  db: Database;
  /** Set for memory-fallback project files: serialised back on close. */
  memoryFile: string | null;
  /** In the pool: closed when the pool goes to another tab. */
  pooled: boolean;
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

/**
 * A tab that takes the pool over from one that just closed can be a moment
 * early: the old tab's worker may still hold the files. Then it tries again.
 */
const patiently = async <T>(
  attempt: () => Promise<T>,
  tries: number
): Promise<T> => {
  try {
    return await attempt();
  } catch (error) {
    if (tries <= 1) {
      throw error;
    }
    await pause(TAKEOVER_PAUSE_MS);
    return await patiently(attempt, tries - 1);
  }
};

const installPool = async (
  sqlite3: Sqlite3Static,
  takeover: boolean
): Promise<{ pool: SAHPoolUtil | null; reason: string }> => {
  try {
    const pool = await patiently(
      async () =>
        await sqlite3.installOpfsSAHPoolVfs({
          directory: POOL_DIRECTORY,
          name: POOL_VFS_NAME,
          // Without this a failed init DELETES the pool directory (all projects).
          preserveOnInitFailure: true,
        }),
      takeover ? TAKEOVER_TRIES : 1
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
 * The database pool. Only the tab that leads asks for it (`tab-link.ts`);
 * `takeover` says another tab held it a moment ago.
 */
const startEngine = async (takeover: boolean): Promise<Engine> => {
  const sqlite3 = await getSqlite();
  const { pool, reason } = await installPool(sqlite3, takeover);
  return {
    pool,
    result: { persistence: pool ? "opfs" : "memory", reason },
    sqlite3,
  };
};

let enginePromise: Promise<Engine> | null = null;
const getEngine = async (takeover = false): Promise<Engine> => {
  enginePromise ??= startEngine(takeover);
  const engine = await enginePromise;
  if (engine.pool?.isPaused()) {
    const { pool } = engine;
    await patiently(async () => await pool.unpauseVfs(), TAKEOVER_TRIES);
  }
  return engine;
};

/**
 * Lets go of the pool so that another tab can lead: closes this worker's
 * connections to it and its files. `false` when the databases live in
 * memory here: handing them on would lose them.
 */
const release = async (): Promise<boolean> => {
  if (!enginePromise) {
    return true;
  }
  const { pool } = await enginePromise;
  if (!pool) {
    return false;
  }
  for (const [id, connection] of connections) {
    if (connection.pooled) {
      connection.db.close();
      connections.delete(id);
    }
  }
  if (!pool.isPaused()) {
    pool.pauseVfs();
  }
  return true;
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

const register = (id: number, connection: Connection): void => {
  if (connections.has(id)) {
    connection.db.close();
    throw new Error(`Database connection ${id} is already open.`);
  }
  configure(connection.db);
  connections.set(id, connection);
};

const open = async (id: number, file: string): Promise<null> => {
  const engine = await getEngine();
  if (engine.pool) {
    await reservePoolCapacity(engine.pool);
    register(id, {
      db: new engine.pool.OpfsSAHPoolDb(file),
      memoryFile: null,
      pooled: true,
    });
    return null;
  }
  register(id, {
    db: openMemoryDatabase(engine.sqlite3, memoryFiles.get(file) ?? null),
    memoryFile: file,
    pooled: false,
  });
  return null;
};

const openBytes = async (
  id: number,
  bytes: Uint8Array | null
): Promise<null> => {
  register(id, {
    db: openMemoryDatabase(await getSqlite(), bytes),
    memoryFile: null,
    pooled: false,
  });
  return null;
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
      throw new Error("Close the project before deleting it.");
    }
  }
  if (engine.pool) {
    engine.pool.unlink(file);
    engine.pool.unlink(`${file}-journal`);
  }
  memoryFiles.delete(file);
  return null;
};

const toSqlValue = (value: unknown): SqlValue => {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number"
  ) {
    return value;
  }
  if (typeof value === "bigint") {
    return Number(value);
  }
  throw new Error(
    "Unsupported SQLite value (BLOB); ports carry text and numbers only."
  );
};

const runQuery = (db: Database, statement: SqlStatement): SqlResult => {
  const columns: string[] = [];
  const rows = db.exec({
    bind: statement.params ? [...statement.params] : undefined,
    columnNames: columns,
    returnValue: "resultRows",
    rowMode: "array",
    sql: statement.sql,
  });
  return { columns, rows: rows.map((row) => row.map(toSqlValue)) };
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
      db.exec({
        bind: statement.params ? [...statement.params] : undefined,
        sql: statement.sql,
      });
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
  if (connection.memoryFile !== null) {
    memoryFiles.set(
      connection.memoryFile,
      exportDatabase(await getSqlite(), connection.db)
    );
  }
  connection.db.close();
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
    case "openBytes": {
      return await openBytes(request.db, request.bytes);
    }
    case "import": {
      return await importFile(request.file, request.bytes);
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
