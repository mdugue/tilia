import { KnownProblemError } from "@urahn/core";
import type { DatabaseAdapter } from "@urahn/core";

import type { TreesApi } from "./api";
import { statementsOf } from "./tree-copy";
import type { TreeCopy } from "./tree-copy";

/** Opens an empty database in the memory of the browser. */
export type OpenEmpty = () => Promise<DatabaseAdapter>;

export const buildCopy = async (
  openEmpty: OpenEmpty,
  copy: TreeCopy
): Promise<DatabaseAdapter> => {
  const db = await openEmpty();
  try {
    // The tables come in the order they were made, not by who names whom,
    // and to find that out row by row takes half a minute for a large tree.
    await db.query({ sql: "PRAGMA foreign_keys = OFF" });
    await db.batch(statementsOf(copy));
    await db.query({ sql: "PRAGMA foreign_keys = ON" });
    return db;
  } catch (error) {
    await db.close().catch(() => null);
    throw error;
  }
};

export interface SyncedDatabase {
  db: DatabaseAdapter;
  /** Takes over what was stored elsewhere; true when there was something. */
  catchUp: () => Promise<boolean>;
}

/**
 * The database of a tree in the account. The server has the tree; here is a
 * copy in memory that answers every read at once. A change goes to the
 * server first and into the copy once it is stored there. The server
 * refuses it when the tree was changed elsewhere in the meantime: then the
 * copy is read anew, and the user stores the change again on top of that.
 */
export const openSyncedDatabase = async ({
  api,
  id,
  onReplaced,
  openEmpty,
}: {
  api: TreesApi;
  id: string;
  /** The copy was read anew because a write was refused. */
  onReplaced: () => void;
  openEmpty: OpenEmpty;
}): Promise<SyncedDatabase> => {
  const first = await api.read(id);
  let { revision } = first;
  let local = await buildCopy(openEmpty, first.copy);
  let closed = false;

  // One after the other: a write needs the revision the one before gave.
  let last: Promise<unknown> = Promise.resolve();
  const inTurn = async <T>(work: () => Promise<T>): Promise<T> => {
    const before = last;
    const mine = (async () => {
      await before.catch(() => null);
      return await work();
    })();
    last = mine;
    return await mine;
  };

  const readAnew = async (): Promise<void> => {
    const state = await api.read(id);
    const next = await buildCopy(openEmpty, state.copy);
    const old = local;
    local = next;
    ({ revision } = state);
    await old.close().catch(() => null);
  };

  const assertOpen = (): void => {
    if (closed) {
      throw new Error("The database is closed.");
    }
  };

  const db: DatabaseAdapter = {
    batch: async (statements) => {
      assertOpen();
      await inTurn(async () => {
        try {
          revision = await api.write(id, revision, [...statements]);
        } catch (error) {
          if (
            error instanceof KnownProblemError &&
            error.code === "changed-elsewhere"
          ) {
            await readAnew();
            onReplaced();
          }
          throw error;
        }
        try {
          await local.batch(statements);
        } catch {
          // Stored, only the copy lags behind.
          await readAnew();
        }
      });
    },
    close: async () => {
      if (closed) {
        return;
      }
      closed = true;
      await inTurn(async () => {
        await local.close();
      });
    },
    exportBytes: async () => {
      assertOpen();
      return await inTurn(async () => await local.exportBytes());
    },
    query: async (statement) => {
      assertOpen();
      return await local.query(statement);
    },
  };

  return {
    catchUp: async () =>
      await inTurn(async () => {
        if (closed || (await api.revision(id)) === revision) {
          return false;
        }
        await readAnew();
        return true;
      }),
    db,
  };
};
