import type {
  DatabaseAdapter,
  SqlResult,
  SqlStatement,
  SqlValue,
} from "@urahn/core";

import type { Invoke } from "./deps";

/** JSON shape of one statement as the Rust commands expect it. */
export interface StatementPayload {
  sql: string;
  params: SqlValue[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const toParam = (value: SqlValue, sql: string): SqlValue => {
  // JSON would silently turn NaN and Infinity into NULL.
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new TypeError(`Non-finite number bound to SQL statement: ${sql}`);
  }
  return value;
};

export const toStatementPayload = (
  statement: SqlStatement
): StatementPayload => ({
  params: (statement.params ?? []).map((value) =>
    toParam(value, statement.sql)
  ),
  sql: statement.sql,
});

/** Each statement keeps its own parameter list; Rust binds them one by one. */
export const toBatchPayload = (
  statements: readonly SqlStatement[]
): StatementPayload[] => statements.map(toStatementPayload);

const toSqlValue = (value: unknown): SqlValue => {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number"
  ) {
    return value;
  }
  throw new TypeError(`Unsupported SQLite value: ${typeof value}`);
};

const toRow = (row: unknown, columnCount: number): SqlValue[] => {
  if (!Array.isArray(row) || row.length !== columnCount) {
    throw new TypeError("Malformed row in query result");
  }
  return row.map(toSqlValue);
};

/** Validates the `db_query` response: rows are arrays in column order. */
export const toSqlResult = (raw: unknown): SqlResult => {
  if (
    !isRecord(raw) ||
    !Array.isArray(raw.columns) ||
    !Array.isArray(raw.rows)
  ) {
    throw new TypeError("Malformed query result");
  }
  const columns = raw.columns.map(String);
  return {
    columns,
    rows: raw.rows.map((row) => toRow(row, columns.length)),
  };
};

/** Raw IPC responses arrive as `ArrayBuffer`; older runtimes send arrays. */
export const toBytes = (raw: unknown): Uint8Array => {
  if (raw instanceof Uint8Array) {
    return raw;
  }
  if (raw instanceof ArrayBuffer) {
    return new Uint8Array(raw);
  }
  if (Array.isArray(raw)) {
    return Uint8Array.from(raw.map(Number));
  }
  throw new TypeError("Malformed binary response");
};

/** Opens `tree.sqlite` in the Rust backend (one connection per file). */
export const openDatabase = async (
  invoke: Invoke,
  databasePath: string,
  options: { create: boolean }
): Promise<DatabaseAdapter> => {
  await invoke("db_open", { create: options.create, path: databasePath });
  return {
    batch: async (statements) => {
      await invoke("db_batch", {
        path: databasePath,
        statements: toBatchPayload(statements),
      });
    },
    close: async () => {
      await invoke("db_close", { path: databasePath });
    },
    exportBytes: async () =>
      toBytes(await invoke("db_export", { path: databasePath })),
    query: async (statement) =>
      toSqlResult(
        await invoke("db_query", {
          path: databasePath,
          statement: toStatementPayload(statement),
        })
      ),
  };
};
