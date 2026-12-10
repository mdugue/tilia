import { beforeAll, describe, expect, test } from "bun:test";

import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import type { Database } from "@sqlite.org/sqlite-wasm";
import type { SqlStatement } from "@urahn/core";

import { runQuery } from "../query";

let db: Database;

/** What SQLite gives value by value, the way the worker read before. */
const valueByValue = ({ params, sql }: SqlStatement): unknown =>
  db.exec({
    bind: params ? [...params] : undefined,
    returnValue: "resultRows",
    rowMode: "array",
    sql,
  });

beforeAll(async () => {
  const sqlite3 = await sqlite3InitModule();
  db = new sqlite3.oo1.DB(":memory:", "c");
  db.exec(`
    CREATE TABLE places (id TEXT PRIMARY KEY, name TEXT, lat REAL, kept INTEGER, note TEXT);
    INSERT INTO places VALUES
      ('a', 'Görlitz', 51.152778, 1, NULL),
      ('b', 'Breslau "Wrocław"', 51.11, 0, 'Zeile 1' || char(10) || 'Zeile 2'),
      ('c', 'Verdun', 0.1 + 0.2, 9007199254740991, ''),
      ('d', '😀 Ö', -1e-300, -42, 'x');
    CREATE TABLE files (id TEXT, bytes BLOB);
    INSERT INTO files VALUES ('f', x'00ff');
    CREATE VIRTUAL TABLE search_index USING fts5(kind, title, body);
    INSERT INTO search_index VALUES
      ('person', 'Sabine Wolf', 'geboren in Görlitz'),
      ('place', 'Görlitz', 'Stadt an der Neiße');
    CREATE TABLE numbers (n INTEGER);
    WITH RECURSIVE c(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM c WHERE n < 3000)
    INSERT INTO numbers SELECT n FROM c;
  `);
});

describe("runQuery", () => {
  test("gives the same rows as reading value by value", () => {
    const statement = { sql: "SELECT * FROM places WHERE kept IS NOT NULL" };
    const result = runQuery(db, statement);
    expect(result.columns).toEqual(["id", "name", "lat", "kept", "note"]);
    expect(result.rows as unknown).toEqual(valueByValue(statement));
    // Reals come back with all their digits.
    expect(result.rows[2]?.[2]).toBe(0.1 + 0.2);
  });

  test("binds parameters and keeps the order asked for", () => {
    const statement = {
      params: [500],
      sql: "SELECT n, n % 7 AS rest FROM numbers WHERE n > ? ORDER BY rest DESC, n",
    };
    const { rows } = runQuery(db, statement);
    expect(rows as unknown).toEqual(valueByValue(statement));
    expect(rows[0]).toEqual([503, 6]);
  });

  test("reads statements with a comment at their end and with WITH", () => {
    const statement = {
      sql: "WITH small AS (SELECT n FROM numbers WHERE n < 4) SELECT n FROM small -- the first three",
    };
    expect(runQuery(db, statement).rows).toEqual([[1], [2], [3]]);
    expect(
      runQuery(db, { sql: "SELECT n FROM numbers WHERE n = 1;" }).rows
    ).toEqual([[1]]);
  });

  test("reads a full-text search with its snippets", () => {
    const statement = {
      params: ['"görlitz"*', 5],
      sql: `SELECT kind, title, snippet(search_index, 2, '[', ']', '…', 4)
        FROM search_index WHERE search_index MATCH ?
        ORDER BY bm25(search_index) LIMIT ?`,
    };
    const { rows } = runQuery(db, statement);
    expect(rows as unknown).toEqual(valueByValue(statement));
    expect(rows).toHaveLength(2);
  });

  test("names columns that share a name the way SQLite gives them", () => {
    const statement = { sql: "SELECT id, id FROM places WHERE id = 'a'" };
    expect(runQuery(db, statement)).toEqual({
      columns: ["id", "id"],
      rows: [["a", "a"]],
    });
  });

  test("answers an empty result and an aggregate", () => {
    expect(runQuery(db, { sql: "SELECT id FROM places WHERE 0" })).toEqual({
      columns: ["id"],
      rows: [],
    });
    expect(runQuery(db, { sql: "SELECT count(*) FROM numbers" }).rows).toEqual([
      [3000],
    ]);
  });

  test("still refuses a BLOB and still reports a broken statement", () => {
    expect(() => runQuery(db, { sql: "SELECT bytes FROM files" })).toThrow(
      "BLOB"
    );
    expect(() => runQuery(db, { sql: "SELECT missing FROM places" })).toThrow(
      "no such column"
    );
  });

  test("runs other statements as they are", () => {
    const { rows } = runQuery(db, {
      params: ["e", "Lauban"],
      sql: "INSERT INTO places (id, name) VALUES (?, ?) RETURNING id, name",
    });
    expect(rows).toEqual([["e", "Lauban"]]);
    expect(runQuery(db, { sql: "PRAGMA foreign_keys" }).rows).toEqual([[0]]);
  });
});
