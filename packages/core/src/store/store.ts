import { createDb } from "../db/client";
import type { TiliaDb } from "../db/client";
import { migrate } from "../db/migrate";
import { uuidv7 } from "../ids";
import type { DatabaseAdapter, SqlStatement } from "../ports";
import { loadSnapshot } from "../snapshot/build";
import type { TreeSnapshot } from "../snapshot/types";
import { rebuildSearchStatements, searchTree } from "./search";
import type { SearchHit, SearchOptions } from "./search";
import { TABLE_INFO } from "./tables";
import { Tx } from "./tx";
import type { WriteOptions } from "./tx";

export const META_KEYS = {
  createdAt: "created_at",
  gedcomHeader: "gedcom_header",
  homePersonId: "home_person_id",
  name: "name",
  treeId: "tree_id",
} as const;

export interface TreeStore {
  adapter: DatabaseAdapter;
  db: TiliaDb;
  /**
   * Runs `build` synchronously to collect statements, then commits them as
   * one atomic batch. Returns whatever `build` returned (usually new ids).
   */
  write: <T>(build: (tx: Tx) => T, options?: WriteOptions) => Promise<T>;
  snapshot: () => Promise<TreeSnapshot>;
  search: (input: string, options?: SearchOptions) => Promise<SearchHit[]>;
  rebuildSearchIndex: () => Promise<void>;
  /** Number of user actions that can be undone. */
  undoDepth: () => Promise<number>;
  /** Reverts the most recent logged action. False if there was none. */
  undo: () => Promise<boolean>;
}

const restoreStatement = (
  logId: string,
  tableName: string,
  entityId: string
): SqlStatement => {
  const info = TABLE_INFO.get(tableName);
  if (!info) {
    throw new Error(`Change log references unknown table "${tableName}"`);
  }
  const assignments = info.columns
    .filter((column) => column !== "id")
    .map((column) => `${column} = json_extract(log.before, '$.${column}')`)
    .join(", ");
  return {
    params: [logId, entityId],
    sql: `UPDATE ${info.name} SET ${assignments}
      FROM (SELECT before FROM change_log WHERE id = ?) AS log
      WHERE ${info.name}.id = ?`,
  };
};

const undoStatements = (
  rows: readonly (readonly (string | number | null)[])[],
  now: number
): SqlStatement[] => {
  const statements: SqlStatement[] = [];
  for (const [logId, tableName, entityId, operation] of rows) {
    const table = String(tableName);
    if (operation === "insert") {
      if (!TABLE_INFO.has(table)) {
        throw new Error(`Change log references unknown table "${table}"`);
      }
      statements.push({
        params: [now, now, entityId ?? null],
        sql: `UPDATE ${table} SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      });
    } else {
      statements.push(restoreStatement(String(logId), table, String(entityId)));
    }
  }
  return statements;
};

export interface OpenTreeOptions {
  /** Injectable clock for tests. */
  now?: () => number;
  /** Project name stored on first open. */
  name?: string;
}

/** Migrates the database and returns the store facade used by all callers. */
export const openTreeStore = async (
  adapter: DatabaseAdapter,
  options: OpenTreeOptions = {}
): Promise<TreeStore> => {
  const now = options.now ?? Date.now;
  await migrate(adapter);
  const db = createDb(adapter);

  const write: TreeStore["write"] = async (build, writeOptions) => {
    const tx = new Tx(db, now(), writeOptions);
    const result = build(tx);
    if (!tx.isEmpty) {
      await adapter.batch(tx.build());
    }
    return result;
  };

  const existing = await adapter.query({
    params: [META_KEYS.treeId],
    sql: "SELECT value FROM tree_meta WHERE key = ?",
  });
  if (existing.rows.length === 0) {
    await write(
      (tx) => {
        tx.setMeta(META_KEYS.treeId, uuidv7());
        tx.setMeta(META_KEYS.createdAt, String(tx.now));
        if (options.name) {
          tx.setMeta(META_KEYS.name, options.name);
        }
      },
      { log: false }
    );
  }

  const undoDepth: TreeStore["undoDepth"] = async () => {
    const { rows } = await adapter.query({
      sql: "SELECT count(DISTINCT transaction_id) FROM change_log",
    });
    return Number(rows[0]?.[0] ?? 0);
  };

  const undo: TreeStore["undo"] = async () => {
    const latest = await adapter.query({
      sql: "SELECT max(transaction_id) FROM change_log",
    });
    const transactionId = latest.rows[0]?.[0];
    if (transactionId === null || transactionId === undefined) {
      return false;
    }
    // Newest change first, so several edits to one row unwind in order.
    const { rows } = await adapter.query({
      params: [transactionId],
      sql: `SELECT id, table_name, entity_id, operation FROM change_log
        WHERE transaction_id = ? ORDER BY id DESC`,
    });
    await adapter.batch([
      ...undoStatements(rows, now()),
      {
        params: [transactionId],
        sql: "DELETE FROM change_log WHERE transaction_id = ?",
      },
      ...rebuildSearchStatements(),
    ]);
    return true;
  };

  return {
    adapter,
    db,
    rebuildSearchIndex: async () => {
      await adapter.batch(rebuildSearchStatements());
    },
    search: async (input, searchOptions) =>
      await searchTree(adapter, input, searchOptions),
    snapshot: async () => await loadSnapshot(db),
    undo,
    undoDepth,
    write,
  };
};
