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
export type WorkerProblemCode = "other-tab";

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

/**
 * A browser's own failure is known by its name ("QuotaExceededError"), so
 * the name goes along with the message.
 */
export const errorMessage = (error: unknown): string => {
  if (error instanceof DOMException) {
    return `${error.name}: ${error.message}`;
  }
  return error instanceof Error ? error.message : String(error);
};

/** The Web Lock the tab that owns the database pool holds while it lives. */
export const POOL_LOCK_NAME = "tilia-sqlite-pool";

/** A failure in the worker whose cause the app can name. */
export class WorkerProblemError extends Error {
  override name = "WorkerProblemError";
  readonly code: WorkerProblemCode;

  constructor(code: WorkerProblemCode, message: string) {
    super(message);
    this.code = code;
  }
}
