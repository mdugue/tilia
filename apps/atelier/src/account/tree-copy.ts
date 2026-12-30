import type { SqlResult, SqlStatement, SqlValue } from "@urahn/core";

/**
 * A whole tree on its way between browser and server: the schema as SQLite
 * wrote it down, and the rows of every table. Both sides build a database
 * from it with the same statements.
 */
export interface TreeCopy {
  tables: string[];
  /** Indexes and triggers: made last, when the rows are in. */
  rest: string[];
  rows: TableRows[];
}

export interface TableRows {
  table: string;
  columns: string[];
  rows: SqlValue[][];
}

/** Tables the server keeps beside the tree in its database. */
const SERVER_TABLES = "atelier_";
/** Counts the writes. */
export const REVISION_TABLE = `${SERVER_TABLES}revision`;
/** Parts of a change too large for one request, until the last is there. */
export const STAGE_TABLE = `${SERVER_TABLES}stage`;

export const SCHEMA_STATEMENT: SqlStatement = {
  sql: "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL ORDER BY rowid",
};

const quote = (name: string): string => `"${name.replaceAll('"', '""')}"`;

const VIRTUAL = /^CREATE VIRTUAL TABLE/iu;

export interface Schema {
  names: string[];
  tables: string[];
  rest: string[];
}

/** What of a schema belongs to the tree, from the rows of `SCHEMA_STATEMENT`. */
export const schemaOf = ({ rows }: SqlResult): Schema => {
  const entries = rows.map(([type, name, sql]) => ({
    name: String(name),
    sql: String(sql),
    type,
  }));
  const virtual = entries.filter(({ sql }) => VIRTUAL.test(sql));
  const own = entries.filter(
    ({ name }) =>
      !name.startsWith(SERVER_TABLES) &&
      !name.startsWith("sqlite_") &&
      // The tables a full-text index keeps for itself come with it.
      !virtual.some((index) => name.startsWith(`${index.name}_`))
  );
  const tables = own.filter(({ type }) => type === "table");
  return {
    names: tables.map(({ name }) => name),
    rest: own.filter(({ type }) => type !== "table").map(({ sql }) => sql),
    tables: tables.map(({ sql }) => sql),
  };
};

export const rowsStatement = (table: string): SqlStatement => ({
  sql: `SELECT * FROM ${quote(table)}`,
});

export const copyFrom = (
  { names, rest, tables }: Schema,
  results: readonly SqlResult[]
): TreeCopy => ({
  rest,
  rows: names.map((table, index) => ({
    columns: results[index]?.columns ?? [],
    rows: results[index]?.rows ?? [],
    table,
  })),
  tables,
});

/** Reads a database whole. */
export const readCopy = async (
  query: (statement: SqlStatement) => Promise<SqlResult>
): Promise<TreeCopy> => {
  const schema = schemaOf(await query(SCHEMA_STATEMENT));
  const results = await Promise.all(
    schema.names.map(async (name) => await query(rowsStatement(name)))
  );
  return copyFrom(schema, results);
};

/** Letters of JSON in one statement. */
const PART_LENGTH = 1_000_000;

/** Cuts the rows into texts of JSON, each an array of rows. */
const partsOf = (rows: readonly SqlValue[][]): string[] => {
  const parts: string[] = [];
  let part: string[] = [];
  let length = 0;
  for (const row of rows) {
    const text = JSON.stringify(row);
    if (length > 0 && length + text.length > PART_LENGTH) {
      parts.push(`[${part.join(",")}]`);
      part = [];
      length = 0;
    }
    part.push(text);
    length += text.length;
  }
  if (part.length > 0) {
    parts.push(`[${part.join(",")}]`);
  }
  return parts;
};

/**
 * One statement for many rows: SQLite takes them out of a text of JSON,
 * where `->>` gives back text, whole numbers, reals and null as they were.
 */
const insertStatements = ({
  columns,
  rows,
  table,
}: TableRows): SqlStatement[] => {
  const names = columns.map(quote).join(", ");
  const values = columns.map((_name, index) => `value ->> ${index}`).join(", ");
  return partsOf(rows).map((part) => ({
    params: [part],
    sql: `INSERT INTO ${quote(table)} (${names}) SELECT ${values} FROM json_each(?)`,
  }));
};

/** What makes an empty database the same tree, in this order. */
export const statementsOf = ({
  rest,
  rows,
  tables,
}: TreeCopy): SqlStatement[] => [
  ...tables.map((sql) => ({ sql })),
  ...rows.flatMap(insertStatements),
  ...rest.map((sql) => ({ sql })),
];
