// Test-only adapter. Never import this from production code: `bun:sqlite`
// does not exist in browsers or the Tauri webview (see AGENTS.md).
import { Database } from "bun:sqlite";

import type {
  DatabaseAdapter,
  SqlResult,
  SqlStatement,
  SqlValue,
} from "../ports";

export interface BunSqliteTestAdapter extends DatabaseAdapter {
  /** The underlying connection, for assertions and custom SQL functions. */
  raw: Database;
  /** Number of `batch` calls so far; lets tests assert atomicity. */
  batchCount: () => number;
}

const normalise = (value: unknown): SqlValue => {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number"
  ) {
    return value;
  }
  if (typeof value === "bigint") {
    return Number(value);
  }
  throw new Error(`Unsupported SQLite value in test adapter: ${typeof value}`);
};

export const createBunSqliteTestAdapter = (
  source: string | Uint8Array = ":memory:"
): BunSqliteTestAdapter => {
  const raw =
    typeof source === "string"
      ? new Database(source)
      : Database.deserialize(source);
  raw.run("PRAGMA foreign_keys = ON");
  let batches = 0;

  const querySync = (statement: SqlStatement): SqlResult => {
    const prepared = raw.prepare(statement.sql);
    const rows = prepared.values(...(statement.params ?? [])) as unknown[][];
    return {
      columns: [...prepared.columnNames],
      rows: rows.map((row) => row.map(normalise)),
    };
  };

  const runAll = raw.transaction((statements: readonly SqlStatement[]) => {
    for (const statement of statements) {
      raw.run(statement.sql, [...(statement.params ?? [])]);
    }
  });

  // `async` so errors surface as rejections, like the real adapters.
  const query = async (statement: SqlStatement): Promise<SqlResult> =>
    await Promise.resolve(querySync(statement));

  const batch = async (statements: readonly SqlStatement[]): Promise<void> => {
    batches += 1;
    await Promise.resolve();
    runAll(statements);
  };

  const close = async (): Promise<void> => {
    await Promise.resolve();
    raw.close();
  };

  const exportBytes = async (): Promise<Uint8Array> =>
    await Promise.resolve(new Uint8Array(raw.serialize()));

  return { batch, batchCount: () => batches, close, exportBytes, query, raw };
};
