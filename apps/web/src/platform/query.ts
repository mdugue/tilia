// Reads the rows of a query for the SQLite worker (`sqlite.worker.ts`).
import type { Database } from "@sqlite.org/sqlite-wasm";
import type { SqlResult, SqlStatement, SqlValue } from "@urahn/core";

const toSqlValue = (value: unknown): SqlValue => {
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
  throw new Error(
    "Unsupported SQLite value (BLOB); ports carry text and numbers only."
  );
};

/** The parameters of a statement as SQLite takes them. */
export const bindOf = (statement: SqlStatement) =>
  statement.params ? [...statement.params] : undefined;

/** Reads value by value: right for every statement, slow for many rows. */
const readByValue = (db: Database, statement: SqlStatement): SqlResult => {
  const columns: string[] = [];
  const rows = db.exec({
    bind: bindOf(statement),
    columnNames: columns,
    returnValue: "resultRows",
    rowMode: "array",
    sql: statement.sql,
  });
  return { columns, rows: rows.map((row) => row.map(toSqlValue)) };
};

const isRow = (value: unknown): value is SqlValue[] => Array.isArray(value);

/** Rows from SQLite's JSON: an array of rows, or one row of an ordered read. */
const parseRows = (text: unknown): SqlValue[][] => {
  const parsed: unknown = typeof text === "string" ? JSON.parse(text) : null;
  if (!Array.isArray(parsed) || !parsed.every(isRow)) {
    throw new Error("SQLite did not answer with rows in JSON.");
  }
  return parsed;
};

const TRAILING_SEMICOLONS = /[\s;]+$/u;
const READ = /^\s*(?:select|with)\b/iu;
const ORDERED = /\border\s+by\b/iu;

const quoteName = (name: string): string => `"${name.replaceAll('"', '""')}"`;

/**
 * The names of the columns a read gives, or `null` where a subquery could
 * not tell them apart (SQLite compares names without case).
 */
const columnsOf = (db: Database, sql: string): string[] | null => {
  const prepared = db.prepare(sql);
  try {
    const names = prepared.getColumnNames();
    const distinct = new Set(names.map((name) => name.toLowerCase()));
    return names.length > 0 && distinct.size === names.length ? names : null;
  } finally {
    prepared.finalize();
  }
};

/**
 * Reads the rows as JSON that SQLite writes itself. Every value that
 * crosses from WebAssembly costs a call and a decoded text of its own:
 * for the 44,000 rows of a large family that was most of a second of
 * every start and every refresh after a save. One text and one
 * `JSON.parse` cost a fraction of it. SQLite writes reals with all their
 * digits, so they read back the same. Where the statement asks for an
 * order, each row stays a text of its own: a plain SELECT over the ordered
 * subquery keeps its order in SQLite (the tests hold it to that), which an
 * aggregate would not promise. One array for all rows is only built where
 * no order is asked.
 */
const readAsJson = (
  db: Database,
  statement: SqlStatement,
  columns: readonly string[]
): SqlValue[][] => {
  const row = `json_array(${columns.map(quoteName).join(", ")})`;
  const ordered = ORDERED.test(statement.sql);
  const texts = db.exec({
    bind: bindOf(statement),
    returnValue: "resultRows",
    rowMode: 0,
    // The line break ends a comment that the statement may end with.
    sql: `SELECT ${ordered ? row : `json_group_array(${row})`} FROM (${statement.sql.replace(TRAILING_SEMICOLONS, "")}\n)`,
  });
  // Ordered: one array per row, joined here; else one array of all rows.
  const json = texts.map((text) => (typeof text === "string" ? text : "null"));
  return parseRows(ordered ? `[${json.join(",")}]` : json[0]);
};

/** Runs one statement and returns its rows. */
export const runQuery = (db: Database, statement: SqlStatement): SqlResult => {
  if (!READ.test(statement.sql)) {
    return readByValue(db, statement);
  }
  try {
    const columns = columnsOf(db, statement.sql);
    if (columns) {
      return { columns, rows: readAsJson(db, statement, columns) };
    }
  } catch {
    // A value JSON cannot hold (a BLOB) or a statement that does not fit
    // in a subquery: read value by value, which gives the rows or the error.
  }
  return readByValue(db, statement);
};
