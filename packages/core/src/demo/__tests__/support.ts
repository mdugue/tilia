import { sha256Hex } from "../../media/service";
import type { SqlValue } from "../../ports";
import { openTreeStore } from "../../store";
import type { TreeStore } from "../../store";
import { DOMAIN_TABLES, tableInfo } from "../../store/tables";
import { createBunSqliteTestAdapter } from "../../testing";

/** A fixed clock, so that even `created_at` is identical between runs. */
const FIXED_NOW = 1_700_000_000_000;

/**
 * Timeout for tests and hooks that generate the large demo. Generating it
 * a few times takes about half of the default 5 s on an ordinary machine and
 * more than that on a slow or busy one, which is no failure of the test.
 */
export const GENERATION_TIMEOUT_MS = 60_000;

export const openTestStore = async (): Promise<TreeStore> =>
  await openTreeStore(createBunSqliteTestAdapter(), { now: () => FIXED_NOW });

export { createMemoryMediaStore } from "../../testing";

export interface TreeDigest {
  /** SHA-256 over every row of every domain table. */
  hash: string;
  /** All primary keys, table by table. */
  ids: string[];
}

/** A digest of the complete content of a tree, for determinism tests. */
export const digestTree = async (store: TreeStore): Promise<TreeDigest> => {
  const ids: string[] = [];
  const parts: SqlValue[][][] = [];
  for (const table of DOMAIN_TABLES) {
    const { name } = tableInfo(table);
    const { rows } = await store.adapter.query({
      sql: `SELECT * FROM ${name} ORDER BY id`,
    });
    parts.push(rows);
    for (const row of rows) {
      ids.push(String(row[0]));
    }
  }
  const bytes = new TextEncoder().encode(JSON.stringify(parts));
  return { hash: await sha256Hex(bytes), ids };
};

export const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;
