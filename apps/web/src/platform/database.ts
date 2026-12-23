import type { DatabaseAdapter, SqlStatement } from "@urahn/core";

import type { RpcClient } from "./rpc";

/**
 * Connections of every tab can meet in one worker (`tab-link.ts`), so
 * their ids are drawn at random instead of counted.
 */
export const allocateConnectionId = (): number => {
  const [id = 0] = crypto.getRandomValues(new Uint32Array(1));
  return id + 1;
};

/** Main-thread `DatabaseAdapter`: a thin proxy to one worker connection. */
export const createWorkerDatabase = (
  rpc: RpcClient,
  connectionId: number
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
    },
    close: async (): Promise<void> => {
      if (closed) {
        return;
      }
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
