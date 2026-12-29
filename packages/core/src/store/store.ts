import { getTableColumns, isNull } from "drizzle-orm";

import { createDb } from "../db/client";
import type { UrahnDb } from "../db/client";
import { migrate } from "../db/migrate";
import { uuidv7 } from "../ids";
import type { DatabaseAdapter, SqlStatement } from "../ports";
import { CHANGE_OPERATIONS, posterDesigns } from "../schema";
import type { ChangeOperation } from "../schema";
import { loadRows, loadSnapshot } from "../snapshot/build";
import type { PosterDesign, TreeRows, TreeSnapshot } from "../snapshot/types";
import { META_KEYS } from "./meta-keys";
import { rebuildSearchStatements, searchTree } from "./search";
import type { SearchHit, SearchOptions } from "./search";
import { TABLE_INFO } from "./tables";
import { SqlTx } from "./tx";
import type { Tx, WriteOptions } from "./tx";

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
  /**
   * Stored user actions that make the project differ from then: made since
   * and in effect, or older and not in the state they were in then.
   */
  count: number;
  /**
   * The earliest moment one of them began to count (made, undone or
   * redone); `null` if there is none.
   */
  oldest: number | null;
}

export interface TreeStore {
  adapter: DatabaseAdapter;
  db: UrahnDb;
  /**
   * Runs `build` synchronously to collect statements, then commits them as
   * one atomic batch. Returns whatever `build` returned (usually new ids).
   */
  write: <T>(build: (tx: Tx) => T, options?: WriteOptions) => Promise<T>;
  snapshot: () => Promise<TreeSnapshot>;
  /** The live rows a snapshot is built from (`buildSnapshot`). */
  rows: () => Promise<TreeRows>;
  /**
   * The designs kept in Gestalten. They are no part of the tree, so they
   * stand beside its snapshot, and their pictures are read only where they
   * are shown (`designPreviews`).
   */
  designs: () => Promise<ReadonlyMap<string, PosterDesign>>;
  designPreviews: () => Promise<ReadonlyMap<string, string | null>>;
  search: (input: string, options?: SearchOptions) => Promise<SearchHit[]>;
  rebuildSearchIndex: () => Promise<void>;
  /**
   * Number of user actions that can be undone. With `since` (epoch ms)
   * only those made, undone or redone from then on.
   */
  undoDepth: (since?: number) => Promise<number>;
  /**
   * Number of undone actions that can be redone. With `since` only those
   * undone from then on.
   */
  redoDepth: (since?: number) => Promise<number>;
  /**
   * Reverts the most recent action, or the last `steps` of them at once: all
   * of them or none. False if there was none.
   */
  undo: (steps?: number) => Promise<boolean>;
  /**
   * The actions made after the one with this id that can be undone, newest
   * first; all of them without one.
   */
  stepsAfter: (id: string | null) => Promise<string[]>;
  /** Whether an action was made here and is not undone now. */
  isInEffect: (id: string) => Promise<boolean>;
  /** Re-applies the action undone last. False if there was none. */
  redo: () => Promise<boolean>;
  /** Recent actions, newest first, undone ones included. */
  history: (limit?: number) => Promise<ChangeEntry[]>;
  /** How far the project is from what it was at `time` (epoch ms). */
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

/** Notes on a step that it was undone or redone at `time`. */
const toggleStatement = (stepId: string, time: number): SqlStatement => ({
  params: [time, stepId],
  sql: "UPDATE change_steps SET toggles = json_insert(toggles, '$[#]', ?) WHERE id = ?",
});

const HISTORY_LIMIT = 50;
/** Older actions are dropped when a project is opened. */
export const HISTORY_KEEP = 300;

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
      // Every stored action is a step, logged or not (`changeSteps`). A
      // logged one replaces whatever was still waiting to be redone: those
      // rows leave the log, their steps stay behind as undone.
      const dropped: SqlStatement[] =
        (writeOptions?.log ?? true)
          ? [{ sql: "DELETE FROM change_log WHERE undone_at IS NOT NULL" }]
          : [];
      const step: SqlStatement[] =
        (writeOptions?.step ?? true)
          ? [
              {
                params: [tx.id, tx.now],
                sql: "INSERT INTO change_steps (id, at) VALUES (?, ?)",
              },
            ]
          : [];
      await adapter.batch([...dropped, ...step, ...tx.build()]);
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

  // The change history keeps its newest steps. Trimmed only when it holds
  // more, so that opening a project writes nothing (see `migrate`); the
  // look stops at the first step past the limit.
  const beyond = await adapter.query({
    params: [HISTORY_KEEP],
    sql: "SELECT 1 FROM (SELECT DISTINCT transaction_id FROM change_log) LIMIT 1 OFFSET ?",
  });
  if (beyond.rows.length > 0) {
    await adapter.batch([
      {
        params: [HISTORY_KEEP],
        sql: `DELETE FROM change_log WHERE transaction_id NOT IN (
          SELECT DISTINCT transaction_id FROM change_log
          ORDER BY transaction_id DESC LIMIT ?)`,
      },
    ]);
  }

  const depth = async (
    condition: string,
    params: readonly number[] = []
  ): Promise<number> => {
    const { rows } = await adapter.query({
      params: [...params],
      sql: `SELECT count(DISTINCT transaction_id) FROM change_log WHERE ${condition}`,
    });
    return Number(rows[0]?.[0] ?? 0);
  };

  // With `since`: made since, or undone and redone since. Either way the
  // person did it in the time asked about.
  const undoDepth: TreeStore["undoDepth"] = async (since) =>
    since === undefined
      ? await depth("undone_at IS NULL")
      : await depth(
          `undone_at IS NULL AND (at >= ?1 OR EXISTS (
            SELECT 1 FROM change_steps AS step, json_each(step.toggles) AS toggle
            WHERE step.id = change_log.transaction_id AND toggle.value >= ?1))`,
          [since]
        );

  const redoDepth: TreeStore["redoDepth"] = async (since) =>
    since === undefined
      ? await depth("undone_at IS NOT NULL")
      : await depth("undone_at >= ?", [since]);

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

  let lastTurn: Promise<unknown> = Promise.resolve();
  /**
   * Undoes and redoes one after the other. Two at once would take the same
   * action for the latest, and the second would note the state the first
   * has already gone back to as the one to redo: the change would be gone.
   */
  const inTurn = async (step: () => Promise<boolean>): Promise<boolean> => {
    const turn = lastTurn.then(step);
    lastTurn = turn.catch(() => null);
    return await turn;
  };

  const undoStep = async (
    transactionId: string,
    time: number
  ): Promise<SqlStatement[]> => {
    // Newest change first, so several edits to one row unwind in order.
    const rows = await rowsOf(transactionId, "DESC");
    const tables = new Set(rows.map((row) => String(row[1])));
    return [
      ...captureAfterStatements(transactionId, tables),
      ...undoStatements(rows, time),
      {
        params: [time, transactionId],
        sql: "UPDATE change_log SET undone_at = ? WHERE transaction_id = ?",
      },
      toggleStatement(transactionId, time),
    ];
  };

  const undoLatest = async (steps: number): Promise<boolean> => {
    const latest = await adapter.query({
      params: [steps],
      sql: `SELECT DISTINCT transaction_id FROM change_log
        WHERE undone_at IS NULL ORDER BY transaction_id DESC LIMIT ?`,
    });
    if (latest.rows.length === 0) {
      return false;
    }
    const time = now();
    const undone = await Promise.all(
      latest.rows.map(async ([id]) => await undoStep(String(id), time))
    );
    await adapter.batch([...undone.flat(), ...rebuildSearchStatements()]);
    return true;
  };

  const stepsAfter: TreeStore["stepsAfter"] = async (id) => {
    const { rows } = await adapter.query({
      // Ids are in the order they were made (UUIDv7).
      params: [id ?? ""],
      sql: `SELECT DISTINCT transaction_id FROM change_log
        WHERE undone_at IS NULL AND transaction_id > ?
        ORDER BY transaction_id DESC`,
    });
    return rows.map(([step]) => String(step));
  };

  const isInEffect: TreeStore["isInEffect"] = async (id) => {
    const { rows } = await adapter.query({
      params: [id],
      sql: "SELECT 1 FROM change_steps WHERE id = ? AND json_array_length(toggles) % 2 = 0",
    });
    return rows.length > 0;
  };

  const redoEarliest = async (): Promise<boolean> => {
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
        params: [transactionId],
        sql: "UPDATE change_log SET undone_at = NULL, after = NULL WHERE transaction_id = ?",
      },
      toggleStatement(String(transactionId), now()),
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
      // A newer step counts while it is in effect, from when it was made. An
      // older one counts if it has been undone or redone an odd number of
      // times since: it is not what it was at `time`, from the first of
      // those moments.
      params: [time],
      sql: `SELECT count(*), min(moment) FROM (
          SELECT at AS moment FROM change_steps
            WHERE at > ?1 AND json_array_length(toggles) % 2 = 0
          UNION ALL
          SELECT min(toggle.value) FROM change_steps, json_each(toggles) AS toggle
            WHERE at <= ?1 AND toggles <> '[]' AND toggle.value > ?1
            GROUP BY change_steps.id HAVING count(*) % 2 = 1)`,
    });
    const [count, oldest] = rows[0] ?? [];
    return {
      count: Number(count ?? 0),
      oldest: typeof oldest === "number" ? oldest : null,
    };
  };

  return {
    adapter,
    changesSince,
    db,
    designPreviews: async () => {
      const rows = await db
        .select({ id: posterDesigns.id, preview: posterDesigns.preview })
        .from(posterDesigns)
        .where(isNull(posterDesigns.deletedAt));
      return new Map(rows.map(({ id, preview }) => [id, preview]));
    },
    designs: async () => {
      const { preview: _preview, ...columns } = getTableColumns(posterDesigns);
      const rows = await db
        .select(columns)
        .from(posterDesigns)
        .where(isNull(posterDesigns.deletedAt));
      return new Map(rows.map((row) => [row.id, row]));
    },
    rebuildSearchIndex: async () => {
      await adapter.batch(rebuildSearchStatements());
    },
    redo: async () => await inTurn(redoEarliest),
    search: async (input, searchOptions) =>
      await searchTree(adapter, input, searchOptions),
    history,
    isInEffect,
    redoDepth,
    rows: async () => await loadRows(db),
    snapshot: async () => await loadSnapshot(db),
    stepsAfter,
    undo: async (steps = 1) =>
      await inTurn(async () => await undoLatest(steps)),
    undoDepth,
    write,
  };
};
