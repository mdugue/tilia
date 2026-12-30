import { describe, expect, test } from "bun:test";

import { createDb, toStatement } from "../db/client";
import { latestMigrationId, migrate } from "../db/migrate";
import { uuidv7 } from "../ids";
import { persons, personNames } from "../schema";
import { createBunSqliteTestAdapter } from "../testing";

const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

describe("uuidv7", () => {
  test("is well-formed and strictly increasing", () => {
    const ids = Array.from({ length: 500 }, () => uuidv7());
    for (const id of ids) {
      expect(id).toMatch(UUID_V7);
    }
    expect(ids.toSorted()).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("the ids of a large import do not run ahead of the clock", () => {
    let last = "";
    for (let made = 0; made < 20_000; made += 1) {
      last = uuidv7();
    }
    const madeAt = Number.parseInt(last.replace("-", "").slice(0, 12), 16);
    expect(madeAt - Date.now()).toBeLessThan(1000);
  });
});

describe("migrations", () => {
  test("apply once and are idempotent", async () => {
    const adapter = createBunSqliteTestAdapter();
    const first = await migrate(adapter);
    expect(first.at(-1)).toBe(latestMigrationId());
    expect(await migrate(adapter)).toEqual([]);
    await adapter.close();
  });

  test("the migrations from before drizzle-kit 1.0 keep their ids", async () => {
    // Databases in use have these ids in `tilia_migrations`; under another
    // id a migration would run a second time.
    const adapter = createBunSqliteTestAdapter();
    const applied = await migrate(adapter);
    expect(applied.slice(0, 4)).toEqual([
      "0000_init",
      "0001_search",
      "0002_change_history",
      "0003_retire_tasks",
    ]);
    await adapter.close();
  });

  test("schema avoids rowid-like column names", async () => {
    const adapter = createBunSqliteTestAdapter();
    await migrate(adapter);
    const { rows } = await adapter.query({
      sql: `SELECT m.name, p.name FROM sqlite_master m, pragma_table_info(m.name) p
            WHERE m.type = 'table' AND lower(p.name) IN ('rowid', 'oid', '_rowid_')`,
    });
    expect(rows).toEqual([]);
    await adapter.close();
  });

  test("FTS5 is available and diacritic-insensitive", async () => {
    const adapter = createBunSqliteTestAdapter();
    await migrate(adapter);
    await adapter.batch([
      {
        params: ["person", "p1", "Johann Müller", "Schäfer in Köln"],
        sql: "INSERT INTO search_index (kind, entity_id, title, body) VALUES (?, ?, ?, ?)",
      },
    ]);
    const { rows } = await adapter.query({
      params: ["mull*"],
      sql: "SELECT entity_id FROM search_index WHERE search_index MATCH ?",
    });
    expect(rows).toEqual([["p1"]]);
    await adapter.close();
  });
});

describe("drizzle over the adapter", () => {
  test("typed round trip incl. booleans and JSON extensions", async () => {
    const adapter = createBunSqliteTestAdapter();
    await migrate(adapter);
    const db = createDb(adapter);
    const now = Date.now();
    const personId = uuidv7();
    await adapter.batch([
      toStatement(
        db.insert(persons).values({
          createdAt: now,
          extensions: [{ tag: "_UID", value: "ABC" }],
          id: personId,
          isLiving: false,
          sex: "F",
          updatedAt: now,
        })
      ),
      toStatement(
        db.insert(personNames).values({
          createdAt: now,
          given: "Anna Maria",
          id: uuidv7(),
          isPrimary: true,
          personId,
          surname: "Meier",
          updatedAt: now,
        })
      ),
    ]);
    expect(adapter.batchCount()).toBeGreaterThan(0);
    const [person] = await db.select().from(persons);
    expect(person?.sex).toBe("F");
    expect(person?.isLiving).toBe(false);
    expect(person?.extensions).toEqual([{ tag: "_UID", value: "ABC" }]);
    const names = await db.select().from(personNames);
    expect(names[0]?.isPrimary).toBe(true);
    await adapter.close();
  });

  test("a failing batch rolls back completely", async () => {
    const adapter = createBunSqliteTestAdapter();
    await migrate(adapter);
    const insert =
      "INSERT INTO tree_meta (key, value, updated_at) VALUES (?, ?, ?)";
    const attempt = adapter.batch([
      { params: ["a", "1", 1], sql: insert },
      { params: ["a", "2", 2], sql: insert },
    ]);
    const outcome = await attempt
      .then(() => "committed")
      .catch(() => "rolled back");
    expect(outcome).toBe("rolled back");
    const { rows } = await adapter.query({
      sql: "SELECT count(*) FROM tree_meta",
    });
    expect(rows).toEqual([[0]]);
    await adapter.close();
  });
});
