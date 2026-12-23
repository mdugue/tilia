import type { ProblemCode, SqlResult, SqlStatement } from "@urahn/core";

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
  | { type: "init"; takeover?: boolean }
  | { type: "release" }
  | { type: "open"; db: number; file: string }
  | { type: "import"; file: string; bytes: Uint8Array }
  | { type: "openCopy"; db: number; bytes: Uint8Array }
  | { type: "deleteFile"; file: string }
  | { type: "query"; db: number; statement: SqlStatement }
  | { type: "batch"; db: number; statements: readonly SqlStatement[] }
  | { type: "export"; db: number }
  | { type: "close"; db: number }
  | { type: "writeFile"; path: readonly string[]; bytes: Uint8Array }
  | { type: "readFile"; path: readonly string[] };

export interface WorkerResults {
  init: InitResult;
  release: boolean;
  open: null;
  import: null;
  openCopy: null;
  deleteFile: null;
  query: SqlResult;
  batch: null;
  export: Uint8Array;
  close: null;
  writeFile: null;
  readFile: Uint8Array;
}

export interface RequestEnvelope {
  id: number;
  request: WorkerRequest;
}

export type ResponseEnvelope =
  | { id: number; ok: true; result: unknown }
  | {
      id: number;
      ok: false;
      error: string;
      code?: ProblemCode;
      /** What kind of error it was: its class name, without the message. */
      name?: string;
      /** Where in the worker it happened: the stack lines, without the message. */
      frames?: string[];
    };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

export const isRequestEnvelope = (value: unknown): value is RequestEnvelope =>
  isRecord(value) && typeof value.id === "number" && isRecord(value.request);

export const isResponseEnvelope = (value: unknown): value is ResponseEnvelope =>
  isRecord(value) &&
  typeof value.id === "number" &&
  typeof value.ok === "boolean";

/**
 * Whether a failure is the browser's own of this name ("NotFoundError"),
 * also when it arrives from the worker, rebuilt as an `Error` by its name.
 */
export const isNamed = (error: unknown, name: string): boolean =>
  error instanceof Error && error.name === name;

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

/** A line of a stack that names a place in the code: V8 (`    at f (url:1:2)`) or Gecko and WebKit (`f@url:1:2`). */
const FRAME_LINE = /^\s+at \S|^[^\s@]*@\S+:\d+:\d+$/u;

/**
 * The lines of a stack that name places in the code. V8 starts a stack
 * with the error's message, which may quote anything; that part is cut
 * off first, and only lines in the form of a frame are kept.
 */
export const stackFrames = (error: Error): string[] => {
  const stack = error.stack ?? "";
  const header = error.message ? `${error.name}: ${error.message}` : error.name;
  const rest = stack.startsWith(header) ? stack.slice(header.length) : stack;
  return rest.split("\n").filter((line) => FRAME_LINE.test(line));
};

/** The Web Lock the tab that leads holds while it owns the database pool. */
export const POOL_LOCK_NAME = "tilia-sqlite-pool";

/**
 * A failure in the worker whose cause the app can name; the main thread
 * turns it into a `KnownProblemError`.
 */
export class WorkerProblemError extends Error {
  override name = "WorkerProblemError";
  readonly code: ProblemCode;

  constructor(code: ProblemCode, message: string) {
    super(message);
    this.code = code;
  }
}
