import type { SqlResult, SqlStatement } from "@tilia/core";

/** Where project data lives: real OPFS, or RAM only (lost on reload). */
export type Persistence = "opfs" | "memory";

export interface InitResult {
  persistence: Persistence;
  /** Why the worker fell back to memory; empty when persistent. */
  reason: string;
}

/**
 * Requests understood by `sqlite.worker.ts`. `db` is a connection id chosen
 * by the main thread; `file` is a virtual file name inside the SAH pool.
 */
export type WorkerRequest =
  | { type: "init" }
  | { type: "open"; db: number; file: string }
  | { type: "openBytes"; db: number; bytes: Uint8Array | null }
  | { type: "import"; file: string; bytes: Uint8Array }
  | { type: "deleteFile"; file: string }
  | { type: "query"; db: number; statement: SqlStatement }
  | { type: "batch"; db: number; statements: readonly SqlStatement[] }
  | { type: "export"; db: number }
  | { type: "close"; db: number }
  | { type: "writeFile"; path: readonly string[]; bytes: Uint8Array }
  | { type: "readFile"; path: readonly string[] };

export interface WorkerResults {
  init: InitResult;
  open: null;
  openBytes: null;
  import: null;
  deleteFile: null;
  query: SqlResult;
  batch: null;
  export: Uint8Array;
  close: null;
  writeFile: null;
  readFile: Uint8Array;
}

export type WorkerRequestType = WorkerRequest["type"];

export interface RequestEnvelope {
  id: number;
  request: WorkerRequest;
}

/** Causes the worker can name; the main thread turns them into a `KnownProblemError`. */
export type WorkerProblemCode = "other-tab" | "storage-full";

export type ResponseEnvelope =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; error: string; code?: WorkerProblemCode };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export const isRequestEnvelope = (value: unknown): value is RequestEnvelope =>
  isRecord(value) && typeof value.id === "number" && isRecord(value.request);

export const isResponseEnvelope = (value: unknown): value is ResponseEnvelope =>
  isRecord(value) &&
  typeof value.id === "number" &&
  typeof value.ok === "boolean";

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

/** The Web Lock the tab that owns the database pool holds while it lives. */
export const POOL_LOCK_NAME = "tilia-sqlite-pool";

export const OTHER_TAB_MESSAGE =
  "Urahn is already open in another tab or window.";

const FULL = /SQLITE_FULL|database or disk is full|QuotaExceeded/u;

/** The cause of a failure in the worker, where it is one the app can name. */
export const workerProblemOf = (
  error: unknown
): WorkerProblemCode | undefined => {
  const text =
    error instanceof Error ? `${error.name} ${error.message}` : String(error);
  if (text.includes(OTHER_TAB_MESSAGE)) {
    return "other-tab";
  }
  return FULL.test(text) ? "storage-full" : undefined;
};
