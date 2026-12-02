import {
  booleanFromInteger,
  dateFromStoredMilliseconds,
  dateFromStoredSeconds,
  refineSqliteCodecs,
} from "drizzle-orm/sqlite-core";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import type {
  SqliteProxyExecutors,
  SqliteRemoteDatabase,
} from "drizzle-orm/sqlite-proxy";

import type { DatabaseAdapter, SqlStatement, SqlValue } from "../ports";

export type TiliaDb = SqliteRemoteDatabase<void>;

/** Anything drizzle can turn into SQL: `db.insert(..).values(..)`, etc. */
export interface SqlBuilder {
  toSQL: () => { sql: string; params: unknown[] };
}

const toSqlValue = (value: unknown): SqlValue => {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === "string" || typeof value === "number") {
    return value;
  }
  if (typeof value === "boolean") {
    return value ? 1 : 0;
  }
  if (typeof value === "bigint") {
    return Number(value);
  }
  return JSON.stringify(value);
};

export const toStatement = (builder: SqlBuilder): SqlStatement => {
  const { sql, params } = builder.toSQL();
  return { params: params.map(toSqlValue), sql };
};

/**
 * How stored values become the values of a column's mode. The proxy driver
 * brings none of its own, since it cannot know what the other side returns;
 * a port hands over what SQLite stores (`SqlValue`). Blob modes are left
 * out: blobs do not cross a port.
 */
const codecs = refineSqliteCodecs({
  "integer:boolean": { normalize: booleanFromInteger },
  "integer:timestamp": { normalize: dateFromStoredSeconds },
  "integer:timestamp_ms": { normalize: dateFromStoredMilliseconds },
  "text:json": { normalize: JSON.parse },
});

type RowMode = "array" | "object" | undefined;
type Row = SqlValue[] | Record<string, SqlValue>;

const asObject = (
  columns: readonly string[],
  row: readonly SqlValue[]
): Record<string, SqlValue> => {
  const record: Record<string, SqlValue> = {};
  for (const [index, column] of columns.entries()) {
    record[column] = row[index] ?? null;
  }
  return record;
};

/**
 * Drizzle on top of a `DatabaseAdapter`. Reads go through drizzle directly;
 * writes are collected with `toStatement` and sent as one atomic `batch`.
 */
export const createDb = (adapter: DatabaseAdapter): TiliaDb => {
  // Drizzle asks for rows as lists, and as objects for raw SQL (`db.all`).
  const all = async (
    sql: string,
    params: unknown[],
    rowMode?: RowMode
  ): Promise<Row[]> => {
    const { columns, rows } = await adapter.query({
      params: params.map(toSqlValue),
      sql,
    });
    return rowMode === "object"
      ? rows.map((row) => asObject(columns, row))
      : rows;
  };
  const get = async (
    sql: string,
    params: unknown[],
    rowMode?: RowMode
  ): Promise<Row | undefined> => {
    const rows = await all(sql, params, rowMode);
    return rows[0];
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- drizzle types both readers as overloads per row mode, which a function that takes the mode as a value cannot be shown to satisfy
  const executors = {
    all,
    get,
    run: async (sql: string, params: unknown[]): Promise<void> => {
      await adapter.batch([{ params: params.map(toSqlValue), sql }]);
    },
  } as SqliteProxyExecutors<void>;
  return drizzle(executors, { codecs });
};
