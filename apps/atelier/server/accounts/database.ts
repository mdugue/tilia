import type { Client, InStatement, Transaction } from "@libsql/client";
import type { SqlResult, SqlStatement, SqlValue } from "@urahn/core";
import { SqliteAdapter, SqliteIntrospector, SqliteQueryCompiler } from "kysely";
import type { DatabaseConnection, Dialect, Driver } from "kysely";

const toLibsql = ({ params, sql }: SqlStatement): InStatement => ({
  args: [...(params ?? [])],
  sql,
});

const toSqlValue = (value: unknown): SqlValue => {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number"
  ) {
    return value;
  }
  throw new Error("Unsupported SQLite value; a tree holds text and numbers.");
};

/** One database on the server: that of the accounts, or that of one tree. */
export interface ServerDatabase {
  query: (statement: SqlStatement) => Promise<SqlResult>;
  /** Several reads of one and the same state. */
  readAll: (statements: readonly SqlStatement[]) => Promise<SqlResult[]>;
  /** All or nothing. */
  batch: (statements: readonly SqlStatement[]) => Promise<void>;
  /**
   * As `batch`, but rows may come before the rows they name: for a copy
   * that arrives in parts.
   */
  fill: (statements: readonly SqlStatement[]) => Promise<void>;
  close: () => void;
}

export const serverDatabase = (client: Client): ServerDatabase => {
  const readAll: ServerDatabase["readAll"] = async (statements) => {
    const results = await client.batch(statements.map(toLibsql), "read");
    return results.map(({ columns, rows }) => ({
      columns,
      rows: rows.map((row) =>
        columns.map((_column, index) => toSqlValue(row[index]))
      ),
    }));
  };
  return {
    batch: async (statements) => {
      await client.batch(statements.map(toLibsql), "write");
    },
    close: () => {
      client.close();
    },
    fill: async (statements) => {
      await client.migrate(statements.map(toLibsql));
    },
    query: async (statement) => {
      const { columns, rows } = await client.execute(toLibsql(statement));
      return {
        columns,
        rows: rows.map((row) =>
          columns.map((_column, index) => toSqlValue(row[index]))
        ),
      };
    },
    readAll,
  };
};

const isInValue = (value: unknown): value is string | number | bigint | null =>
  value === null || ["bigint", "number", "string"].includes(typeof value);

/** What Better Auth needs to keep its tables in libSQL. */
class LibsqlConnection implements DatabaseConnection {
  readonly client: Client;
  transaction: Transaction | null = null;

  constructor(client: Client) {
    this.client = client;
  }

  // oxlint-disable-next-line typescript/no-unnecessary-type-parameters -- as Kysely declares it
  executeQuery: DatabaseConnection["executeQuery"] = async <Row>({
    parameters,
    sql,
  }: {
    parameters: readonly unknown[];
    sql: string;
  }) => {
    const args = parameters.map((value) => {
      if (!isInValue(value)) {
        throw new Error("Unsupported parameter for the accounts database.");
      }
      return value;
    });
    const result = await (this.transaction ?? this.client).execute({
      args,
      sql,
    });
    return {
      insertId: result.lastInsertRowid,
      numAffectedRows: BigInt(result.rowsAffected),
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- Kysely names the row, SQLite sends it
      rows: result.rows.map((row) => ({ ...row })) as Row[],
    };
  };

  // oxlint-disable-next-line eslint/class-methods-use-this -- Kysely asks for it
  streamQuery(): never {
    throw new Error("The accounts database does not stream.");
  }
}

const own = (connection: DatabaseConnection): LibsqlConnection => {
  if (!(connection instanceof LibsqlConnection)) {
    throw new TypeError("Not a connection of this driver.");
  }
  return connection;
};

export const libsqlDialect = (client: Client): Dialect => ({
  createAdapter: () => new SqliteAdapter(),
  createDriver: (): Driver => ({
    acquireConnection: async () =>
      await Promise.resolve(new LibsqlConnection(client)),
    beginTransaction: async (connection) => {
      own(connection).transaction = await client.transaction("write");
    },
    commitTransaction: async (connection) => {
      await own(connection).transaction?.commit();
      own(connection).transaction = null;
    },
    destroy: async () => {
      await Promise.resolve();
      client.close();
    },
    init: async () => {
      await Promise.resolve();
    },
    releaseConnection: async () => {
      await Promise.resolve();
    },
    rollbackTransaction: async (connection) => {
      await own(connection).transaction?.rollback();
      own(connection).transaction = null;
    },
  }),
  createIntrospector: (db) => new SqliteIntrospector(db),
  createQueryCompiler: () => new SqliteQueryCompiler(),
});
