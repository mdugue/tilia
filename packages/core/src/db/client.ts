import {
  booleanFromInteger,
  refineSqliteCodecs,
} from "drizzle-orm/sqlite-core";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import type { SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy";

import type { DatabaseAdapter, SqlStatement, SqlValue } from "../ports";

/**
 * Without drizzle's raw `all` / `get`: they want rows as objects, and raw SQL
 * goes through the `DatabaseAdapter` (see `store/search.ts`).
 */
export type TiliaDb = Omit<SqliteRemoteDatabase<void>, "all" | "get">;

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

const statementOf = (sql: string, params: unknown[]): SqlStatement => ({
  params: params.map(toSqlValue),
  sql,
});

export const toStatement = (builder: SqlBuilder): SqlStatement => {
  const { sql, params } = builder.toSQL();
  return statementOf(sql, params);
};

/**
 * How stored values become the values of a column's mode. The proxy driver
 * brings none of its own; these are the modes the schema uses.
 */
const codecs = refineSqliteCodecs({
  "integer:boolean": { normalize: booleanFromInteger },
  "text:json": { normalize: JSON.parse },
});

/**
 * Drizzle on top of a `DatabaseAdapter`. Reads go through drizzle directly;
 * writes are collected with `toStatement` and sent as one atomic `batch`.
 */
export const createDb = (adapter: DatabaseAdapter): TiliaDb => {
  const all = async (
    sql: string,
    params: unknown[],
    rowMode?: "array" | "object"
  ): Promise<SqlValue[][]> => {
    if (rowMode === "object") {
      // Only drizzle's raw `db.all` / `db.get` ask for this.
      throw new Error("Raw SQL goes through the DatabaseAdapter, not drizzle");
    }
    const { rows } = await adapter.query(statementOf(sql, params));
    return rows;
  };
  return drizzle(
    {
      all,
      get: async (sql, params: unknown[], rowMode) => {
        const rows = await all(sql, params, rowMode);
        return rows[0];
      },
      run: async (sql, params: unknown[]) => {
        await adapter.batch([statementOf(sql, params)]);
      },
    },
    { codecs }
  );
};
