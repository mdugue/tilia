import type { DatabaseAdapter, SqlStatement } from "@urahn/core";

import type { RpcClient } from "./rpc";

export interface DatabaseHooks {
  /** Runs after every committed batch (folder mode schedules a flush). */
  afterBatch?: () => void;
  /** Runs before the worker connection is closed (folder mode flushes). */
  beforeClose?: () => Promise<void>;
}

let nextConnectionId = 1;

export const allocateConnectionId = (): number => {
  const id = nextConnectionId;
  nextConnectionId += 1;
  return id;
};

/** Main-thread `DatabaseAdapter`: a thin proxy to one worker connection. */
export const createWorkerDatabase = (
  rpc: RpcClient,
  connectionId: number,
  hooks: DatabaseHooks = {}
): DatabaseAdapter => {
  let closed = false;

  const assertOpen = (): void => {
    if (closed) {
      throw new Error("The database is closed.");
    }
  };

  return {
    batch: async (statements: readonly SqlStatement[]): Promise<void> => {
      assertOpen();
      await rpc.call({ db: connectionId, statements, type: "batch" });
      hooks.afterBatch?.();
    },
    close: async (): Promise<void> => {
      if (closed) {
        return;
      }
      // If the final flush fails the connection stays open: the data only
      // exists in the worker, and the caller can retry `close()`.
      await hooks.beforeClose?.();
      closed = true;
      await rpc.call({ db: connectionId, type: "close" });
    },
    exportBytes: async (): Promise<Uint8Array> => {
      assertOpen();
      return await rpc.call({ db: connectionId, type: "export" });
    },
    query: async (statement: SqlStatement) => {
      assertOpen();
      return await rpc.call({ db: connectionId, statement, type: "query" });
    },
  };
};
