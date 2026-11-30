import { drizzle } from "drizzle-orm/sqlite-proxy";
import type { SqliteRemoteDatabase } from "drizzle-orm/sqlite-proxy";

import type { DatabaseAdapter, SqlStatement, SqlValue } from "../ports";
// oxlint-disable-next-line import/no-namespace -- drizzle wants the schema as one object
import * as schema from "../schema";

export type TiliaDb = SqliteRemoteDatabase<typeof schema>;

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
 * Drizzle on top of a `DatabaseAdapter`. Reads go through drizzle directly;
 * writes are collected with `toStatement` and sent as one atomic `batch`.
 */
export const createDb = (adapter: DatabaseAdapter): TiliaDb =>
  drizzle(
    async (sql, params: unknown[], method) => {
      const statement = { params: params.map(toSqlValue), sql };
      if (method === "run") {
        await adapter.batch([statement]);
        return { rows: [] };
      }
      const { rows } = await adapter.query(statement);
      // Drizzle expects the bare row (not a list of rows) for `get`.
      return { rows: method === "get" ? (rows[0] ?? []) : rows };
    },
    { schema }
  );
