import { KnownProblemError } from "@urahn/core";
import type { ProblemCode } from "@urahn/core";

import { isResponseEnvelope, POOL_LOCK_NAME, stackFrames } from "./protocol";
import type {
  RequestEnvelope,
  ResponseEnvelope,
  WorkerRequest,
  WorkerResults,
} from "./protocol";

/** Resolves once no tab holds the database pool any more. */
const poolIsFree = async (): Promise<void> => {
  await navigator.locks.request(POOL_LOCK_NAME, () => null);
};

/** What ends by itself: a start that failed for another tab can be tried again. */
const WAITS: Partial<Record<ProblemCode, () => Promise<void>>> = {
  "other-tab": poolIsFree,
};

/** A class name as code writes it, e.g. `NotFoundError` or `SQLite3Error`. */
const ERROR_NAME = /^[A-Za-z_$][\w$]{0,79}$/u;

type Failure = Extract<ResponseEnvelope, { ok: false }>;

/**
 * The worker's error, rebuilt on this side: same message, same kind, and
 * a stack that starts in the worker where it was thrown and goes on here
 * where it was asked for. Without that, every failure in the worker looks
 * alike: a plain `Error` thrown by this file.
 */
const workerError = (data: Failure): Error => {
  const error = new Error(data.error);
  const here = stackFrames(error);
  if (data.name !== undefined && ERROR_NAME.test(data.name)) {
    error.name = data.name;
  }
  if (data.frames !== undefined) {
    const header = error.message
      ? `${error.name}: ${error.message}`
      : error.name;
    error.stack = [header, ...data.frames, ...here].join("\n");
  }
  return error;
};

/** The slice of `Worker` the RPC client needs; tests pass a fake. */
export interface WorkerPort {
  postMessage: (message: RequestEnvelope, transfer: Transferable[]) => void;
  addEventListener: (
    type: "message" | "error",
    listener: (event: { data?: unknown; message?: string }) => void
  ) => void;
}

interface Pending {
  resolve: (result: unknown) => void;
  reject: (error: Error) => void;
}

export interface RpcClient {
  call: <R extends WorkerRequest>(
    request: R,
    transfer?: Transferable[]
  ) => Promise<WorkerResults[R["type"]]>;
  /** Number of requests still waiting for a response. */
  pendingCount: () => number;
}

/**
 * Promise-based request/response over `postMessage`. Every request carries a
 * fresh id; the response with the same id settles it. A worker `error` event
 * rejects everything that is still pending.
 */
export const createRpcClient = (port: WorkerPort): RpcClient => {
  const pending = new Map<number, Pending>();
  let nextId = 1;

  port.addEventListener("message", (event) => {
    const { data } = event;
    if (!isResponseEnvelope(data)) {
      return;
    }
    const entry = pending.get(data.id);
    if (!entry) {
      return;
    }
    pending.delete(data.id);
    if (data.ok) {
      entry.resolve(data.result);
    } else {
      const cause = workerError(data);
      entry.reject(
        data.code
          ? new KnownProblemError(data.code, {
              cause,
              until: WAITS[data.code],
            })
          : cause
      );
    }
  });

  port.addEventListener("error", (event) => {
    const error = new Error(
      `Database worker failed: ${event.message ?? "unknown error"}`
    );
    error.name = "DatabaseWorkerError";
    for (const entry of pending.values()) {
      entry.reject(error);
    }
    pending.clear();
  });

  const call = async <R extends WorkerRequest>(
    request: R,
    transfer: Transferable[] = []
  ): Promise<WorkerResults[R["type"]]> => {
    const id = nextId;
    nextId += 1;
    const { promise, resolve, reject } = Promise.withResolvers<unknown>();
    pending.set(id, { reject, resolve });
    try {
      port.postMessage({ id, request }, transfer);
    } catch (error) {
      pending.delete(id);
      throw error instanceof Error ? error : new Error(String(error));
    }
    const result = await promise;
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the worker answers each request type with its matching result shape (protocol.ts)
    return result as WorkerResults[R["type"]];
  };

  return { call, pendingCount: () => pending.size };
};
