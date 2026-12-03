import { createDb } from "../db/client";
import type { TiliaDb } from "../db/client";
import { migrate } from "../db/migrate";
import { uuidv7 } from "../ids";
import type { DatabaseAdapter, SqlStatement } from "../ports";
import { CHANGE_OPERATIONS } from "../schema";
import type { ChangeOperation } from "../schema";
import { loadRows, loadSnapshot } from "../snapshot/build";
import type { TreeRows, TreeSnapshot } from "../snapshot/types";
import { rebuildSearchStatements, searchTree } from "./search";
import type { SearchHit, SearchOptions } from "./search";
import { TABLE_INFO } from "./tables";
import { SqlTx } from "./tx";
import type { Tx, WriteOptions } from "./tx";

export const META_KEYS = {
  createdAt: "created_at",
  /**
   * The undone steps a new action last dropped, as "<earliest at>/<latest
   * undone_at>"; `updated_at` is when they were dropped.
   */
  droppedUndo: "history_dropped_undo",
  gedcomHeader: "gedcom_header",
  homePersonId: "home_person_id",
  name: "name",
  treeId: "tree_id",
  /** Its `updated_at` is when something was last stored outside the change history. */
  unlogged: "history_unlogged",
} as const;

/** One kind of change inside a user action, e.g. "2 events updated". */
export interface ChangeSummary {
  tableName: string;
  operation: ChangeOperation;
  count: number;
  /** One of the changed records, to name the action after. */
  entityId: string;
}

/** One user action in the change history. */
export interface ChangeEntry {
  id: string;
  /** Epoch milliseconds. */
  at: number;
  /** True while the action is undone and can be redone. */
  undone: boolean;
  changes: ChangeSummary[];
  /** Name found in the changed name rows, for records that no longer exist. */
  nameHint: string | null;
}

/** What has been done to a project after a point in time. */
export interface ChangesSince {
  /** User actions, not counting undone ones. */
  count: number;
  /** When the first of them was made; `null` if there is none. */
  oldest: number | null;
}

export interface TreeStore {
  adapter: DatabaseAdapter;
  db: TiliaDb;
  /**
   * Runs `build` synchronously to collect statements, then commits them as
   * one atomic batch. Returns whatever `build` returned (usually new ids).
   */
  write: <T>(build: (tx: Tx) => T, options?: WriteOptions) => Promise<T>;
  snapshot: () => Promise<TreeSnapshot>;
  /** The live rows a snapshot is built from (`buildSnapshot`). */
  rows: () => Promise<TreeRows>;
  search: (input: string, options?: SearchOptions) => Promise<SearchHit[]>;
  rebuildSearchIndex: () => Promise<void>;
  /** Number of user actions that can be undone. */
  undoDepth: () => Promise<number>;
  /** Number of undone actions that can be redone. */
  redoDepth: () => Promise<number>;
  /** Reverts the most recent action. False if there was none. */
  undo: () => Promise<boolean>;
  /** Re-applies the action undone last. False if there was none. */
  redo: () => Promise<boolean>;
  /** Recent actions, newest first, undone ones included. */
  history: (limit?: number) => Promise<ChangeEntry[]>;
  /** The actions in effect that were made after `time` (epoch ms). */
  changesSince: (time: number) => Promise<ChangesSince>;
}

const requireTable = (tableName: string) => {
  const info = TABLE_INFO.get(tableName);
  if (!info) {
    throw new Error(`Change log references unknown table "${tableName}"`);
  }
  return info;
};

/** Sets every column of a row from a JSON image stored in the change log. */
const imageStatement = (
  image: "before" | "after",
  logId: string,
  tableName: string,
  entityId: string
): SqlStatement => {
  const info = requireTable(tableName);
  const assignments = info.columns
    .filter((column) => column !== "id")
    .map((column) => `${column} = json_extract(log.image, '$.${column}')`)
    .join(", ");
  return {
    params: [logId, entityId],
    sql: `UPDATE ${info.name} SET ${assignments}
      FROM (SELECT ${image} AS image FROM change_log WHERE id = ?) AS log
      WHERE ${info.name}.id = ? AND log.image IS NOT NULL`,
  };
};

/** Records how the touched rows look now, so the undo can be redone. */
const captureAfterStatements = (
  transactionId: string,
  tableNames: Iterable<string>
): SqlStatement[] =>
  [...tableNames].map((tableName) => {
    const info = requireTable(tableName);
    const image = info.columns
      .map((column) => `'${column}', ${column}`)
      .join(", ");
    return {
      params: [transactionId, info.name],
      sql: `UPDATE change_log SET after = (
          SELECT json_object(${image}) FROM ${info.name}
          WHERE ${info.name}.id = change_log.entity_id)
        WHERE transaction_id = ? AND table_name = ?`,
    };
  });

type LogRow = readonly (string | number | null)[];

const undoStatements = (rows: readonly LogRow[], now: number) => {
  const statements: SqlStatement[] = [];
  for (const [logId, tableName, entityId, operation] of rows) {
    const table = requireTable(String(tableName));
    if (operation === "insert") {
      statements.push({
        params: [now, now, entityId ?? null],
        sql: `UPDATE ${table.name} SET deleted_at = ?, updated_at = ? WHERE id = ?`,
      });
    } else {
      statements.push(
        imageStatement("before", String(logId), table.name, String(entityId))
      );
    }
  }
  return statements;
};

const redoStatements = (rows: readonly LogRow[]): SqlStatement[] =>
  rows.map(([logId, tableName, entityId]) =>
    imageStatement("after", String(logId), String(tableName), String(entityId))
  );

const HISTORY_LIMIT = 50;
/** Older actions are dropped when a project is opened. */
const HISTORY_KEEP = 300;

const isOperation = (value: unknown): value is ChangeOperation =>
  CHANGE_OPERATIONS.some((operation) => operation === value);

const toHistory = (rows: readonly LogRow[]): ChangeEntry[] => {
  const entries = new Map<string, ChangeEntry>();
  for (const [
    id,
    at,
    undone,
    tableName,
    operation,
    count,
    entityId,
    hint,
  ] of rows) {
    const key = String(id);
    const entry = entries.get(key) ?? {
      at: Number(at),
      changes: [],
      id: key,
      nameHint: typeof hint === "string" && hint.trim() ? hint.trim() : null,
      undone: Number(undone) === 1,
    };
    if (isOperation(operation)) {
      entry.changes.push({
        count: Number(count),
        entityId: String(entityId),
        operation,
        tableName: String(tableName),
      });
    }
    entries.set(key, entry);
  }
  return [...entries.values()];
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
    const tx = new SqlTx(db, now(), writeOptions);
    const result = build(tx);
    if (!tx.isEmpty) {
      const logged = writeOptions?.log ?? true;
      // A new action replaces whatever was still waiting to be redone.
      // Both leave no trace in the change history, so each leaves a note
      // for whoever asks what changed since a moment (`changesSince`). The
      // note on dropped steps spans all drops (earliest step, latest undo)
      // and counts as one change, however many steps were dropped: it says
      // that the project differs, not by how much.
      const notes: SqlStatement[] = logged
        ? [
            {
              params: [META_KEYS.droppedUndo, tx.now],
              sql: `INSERT INTO tree_meta (key, value, updated_at)
                SELECT ?, min(at) || '/' || max(undone_at), ? FROM change_log
                WHERE undone_at IS NOT NULL HAVING count(*) > 0
                ON CONFLICT (key) DO UPDATE SET
                  value = min(
                      CAST(tree_meta.value AS INTEGER),
                      CAST(excluded.value AS INTEGER)
                    ) || '/' || max(
                      CAST(substr(tree_meta.value, instr(tree_meta.value, '/') + 1) AS INTEGER),
                      CAST(substr(excluded.value, instr(excluded.value, '/') + 1) AS INTEGER)
                    ),
                  updated_at = excluded.updated_at`,
            },
            { sql: "DELETE FROM change_log WHERE undone_at IS NOT NULL" },
          ]
        : [
            {
              params: [META_KEYS.unlogged, tx.now],
              sql: `INSERT INTO tree_meta (key, value, updated_at)
                VALUES (?, '', ?)
                ON CONFLICT (key) DO UPDATE SET updated_at = excluded.updated_at`,
            },
          ];
      await adapter.batch([...notes, ...tx.build()]);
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

  await adapter.batch([
    {
      params: [HISTORY_KEEP],
      sql: `DELETE FROM change_log WHERE transaction_id NOT IN (
        SELECT DISTINCT transaction_id FROM change_log
        ORDER BY transaction_id DESC LIMIT ?)`,
    },
  ]);

  const depth = async (condition: string): Promise<number> => {
    const { rows } = await adapter.query({
      sql: `SELECT count(DISTINCT transaction_id) FROM change_log WHERE ${condition}`,
    });
    return Number(rows[0]?.[0] ?? 0);
  };

  const rowsOf = async (
    transactionId: string | number,
    order: "ASC" | "DESC"
  ): Promise<LogRow[]> => {
    const { rows } = await adapter.query({
      params: [transactionId],
      sql: `SELECT id, table_name, entity_id, operation FROM change_log
        WHERE transaction_id = ? ORDER BY id ${order}`,
    });
    return rows;
  };

  const undo: TreeStore["undo"] = async () => {
    const latest = await adapter.query({
      sql: "SELECT max(transaction_id) FROM change_log WHERE undone_at IS NULL",
    });
    const transactionId = latest.rows[0]?.[0];
    if (transactionId === null || transactionId === undefined) {
      return false;
    }
    // Newest change first, so several edits to one row unwind in order.
    const rows = await rowsOf(transactionId, "DESC");
    const tables = new Set(rows.map((row) => String(row[1])));
    const time = now();
    await adapter.batch([
      ...captureAfterStatements(String(transactionId), tables),
      ...undoStatements(rows, time),
      {
        params: [time, transactionId],
        sql: "UPDATE change_log SET undone_at = ? WHERE transaction_id = ?",
      },
      ...rebuildSearchStatements(),
    ]);
    return true;
  };

  const redo: TreeStore["redo"] = async () => {
    const earliest = await adapter.query({
      sql: "SELECT min(transaction_id) FROM change_log WHERE undone_at IS NOT NULL",
    });
    const transactionId = earliest.rows[0]?.[0];
    if (transactionId === null || transactionId === undefined) {
      return false;
    }
    await adapter.batch([
      ...redoStatements(await rowsOf(transactionId, "ASC")),
      {
        params: [now(), transactionId],
        sql: "UPDATE change_log SET undone_at = NULL, after = NULL, redone_at = ? WHERE transaction_id = ?",
      },
      ...rebuildSearchStatements(),
    ]);
    return true;
  };

  const history: TreeStore["history"] = async (limit = HISTORY_LIMIT) => {
    const { rows } = await adapter.query({
      params: [limit],
      sql: `SELECT c.transaction_id, min(c.at), max(c.undone_at IS NOT NULL),
          c.table_name, c.operation, count(*), min(c.entity_id),
          (SELECT trim(coalesce(json_extract(n.before, '$.given'), '') || ' ' ||
                       coalesce(json_extract(n.before, '$.surname'), ''))
             FROM change_log n
            WHERE n.transaction_id = c.transaction_id
              AND n.table_name = 'person_names' AND n.before IS NOT NULL
            LIMIT 1)
        FROM change_log c
        WHERE c.transaction_id IN (
          SELECT DISTINCT transaction_id FROM change_log
          ORDER BY transaction_id DESC LIMIT ?)
        GROUP BY c.transaction_id, c.table_name, c.operation
        ORDER BY c.transaction_id DESC`,
    });
    return toHistory(rows);
  };

  const changesSince: TreeStore["changesSince"] = async (time) => {
    const { rows } = await adapter.query({
      // An action made before `time` and undone or redone after it changed
      // the project as well: it counts from that moment.
      params: [time, time, time, time, time],
      sql: `SELECT count(DISTINCT transaction_id),
          min(CASE WHEN undone_at IS NOT NULL THEN undone_at
            WHEN at > ? THEN at ELSE redone_at END)
        FROM change_log
        WHERE (undone_at IS NULL AND (at > ? OR redone_at > ?))
          OR (undone_at > ? AND at <= ?)`,
    });
    const notes = await adapter.query({
      // Dropped steps changed the project only if one of them was in effect
      // at `time` and undone after it; `CAST` reads the number before the "/".
      params: [
        META_KEYS.unlogged,
        time,
        META_KEYS.droppedUndo,
        time,
        time,
        time,
      ],
      sql: `SELECT updated_at FROM tree_meta
        WHERE (key = ? AND updated_at > ?)
          OR (key = ? AND updated_at > ? AND CAST(value AS INTEGER) <= ?
            AND CAST(substr(value, instr(value, '/') + 1) AS INTEGER) > ?)`,
    });
    const [count, oldest] = rows[0] ?? [];
    const moments = [oldest, ...notes.rows.map((row) => row[0])].filter(
      (moment) => typeof moment === "number"
    );
    return {
      count: Number(count ?? 0) + notes.rows.length,
      oldest: moments.length > 0 ? Math.min(...moments) : null,
    };
  };

  return {
    adapter,
    changesSince,
    db,
    rebuildSearchIndex: async () => {
      await adapter.batch(rebuildSearchStatements());
    },
    search: async (input, searchOptions) =>
      await searchTree(adapter, input, searchOptions),
    history,
    redo,
    redoDepth: async () => await depth("undone_at IS NOT NULL"),
    rows: async () => await loadRows(db),
    snapshot: async () => await loadSnapshot(db),
    undo,
    undoDepth: async () => await depth("undone_at IS NULL"),
    write,
  };
};
