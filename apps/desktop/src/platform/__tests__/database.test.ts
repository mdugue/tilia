import { describe, expect, test } from "bun:test";

import {
  openDatabase,
  toBatchPayload,
  toBytes,
  toSqlResult,
  toStatementPayload,
} from "../database";
import type { Invoke } from "../deps";

const DB_PATH = "/docs/Urahn/Meier.urahn/tree.sqlite";

const recordingInvoke = (
  responses: Record<string, unknown>
): { invoke: Invoke; calls: [string, unknown][] } => {
  const calls: [string, unknown][] = [];
  return {
    calls,
    invoke: async (command, args) => {
      calls.push([command, args]);
      return await Promise.resolve(responses[command]);
    },
  };
};

describe("statement payloads", () => {
  test("a statement without params gets an empty list", () => {
    expect(toStatementPayload({ sql: "SELECT 1" })).toEqual({
      params: [],
      sql: "SELECT 1",
    });
  });

  test("a batch keeps every statement's params separate and in order", () => {
    const payload = toBatchPayload([
      { params: ["p1", 1, null], sql: "INSERT INTO a VALUES (?, ?, ?)" },
      { sql: "DELETE FROM b" },
      { params: [0.5, "b1"], sql: "UPDATE b SET r = ? WHERE id = ?" },
    ]);
    expect(payload).toEqual([
      { params: ["p1", 1, null], sql: "INSERT INTO a VALUES (?, ?, ?)" },
      { params: [], sql: "DELETE FROM b" },
      { params: [0.5, "b1"], sql: "UPDATE b SET r = ? WHERE id = ?" },
    ]);
  });

  test("non-finite numbers are rejected instead of becoming NULL", () => {
    expect(() =>
      toStatementPayload({ params: [Number.NaN], sql: "SELECT ?" })
    ).toThrow("Non-finite number");
  });
});

describe("toSqlResult", () => {
  test("passes rows through as arrays in column order", () => {
    const result = toSqlResult({
      columns: ["id", "id", "n"],
      rows: [
        ["a", "b", 1],
        ["c", null, 2.5],
      ],
    });
    expect(result).toEqual({
      columns: ["id", "id", "n"],
      rows: [
        ["a", "b", 1],
        ["c", null, 2.5],
      ],
    });
  });

  test("accepts the empty result of a write", () => {
    expect(toSqlResult({ columns: [], rows: [] })).toEqual({
      columns: [],
      rows: [],
    });
  });

  test("rejects malformed responses", () => {
    expect(() => toSqlResult(null)).toThrow("Malformed query result");
    expect(() => toSqlResult({ columns: ["a"] })).toThrow(
      "Malformed query result"
    );
    expect(() => toSqlResult({ columns: ["a"], rows: [["x", "y"]] })).toThrow(
      "Malformed row"
    );
    expect(() => toSqlResult({ columns: ["a"], rows: [{ a: 1 }] })).toThrow(
      "Malformed row"
    );
    expect(() => toSqlResult({ columns: ["a"], rows: [[true]] })).toThrow(
      "Unsupported SQLite value"
    );
  });
});

describe("toBytes", () => {
  test("accepts ArrayBuffer, Uint8Array and number arrays", () => {
    const expected = new Uint8Array([1, 2, 3]);
    expect(toBytes(expected.buffer)).toEqual(expected);
    expect(toBytes(expected)).toEqual(expected);
    expect(toBytes([1, 2, 3])).toEqual(expected);
    expect(() => toBytes("nope")).toThrow("Malformed binary response");
  });
});

describe("openDatabase", () => {
  test("opens the file first and routes every call to its path", async () => {
    const { calls, invoke } = recordingInvoke({
      db_export: new Uint8Array([7]).buffer,
      db_query: { columns: ["n"], rows: [[1]] },
    });
    const db = await openDatabase(invoke, DB_PATH, { create: true });

    const result = await db.query({ params: [1], sql: "SELECT ? AS n" });
    await db.batch([{ sql: "DELETE FROM a" }]);
    const bytes = await db.exportBytes();
    await db.close();

    expect(result).toEqual({ columns: ["n"], rows: [[1]] });
    expect(bytes).toEqual(new Uint8Array([7]));
    expect(calls).toEqual([
      ["db_open", { create: true, path: DB_PATH }],
      [
        "db_query",
        { path: DB_PATH, statement: { params: [1], sql: "SELECT ? AS n" } },
      ],
      [
        "db_batch",
        { path: DB_PATH, statements: [{ params: [], sql: "DELETE FROM a" }] },
      ],
      ["db_export", { path: DB_PATH }],
      ["db_close", { path: DB_PATH }],
    ]);
  });

  test("a batch is exactly one backend call", async () => {
    const { calls, invoke } = recordingInvoke({});
    const db = await openDatabase(invoke, DB_PATH, { create: false });
    await db.batch([{ sql: "A" }, { sql: "B" }, { sql: "C" }]);
    expect(calls.filter(([command]) => command === "db_batch")).toHaveLength(1);
  });
});
