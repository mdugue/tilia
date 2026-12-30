import type { SqlStatement } from "@urahn/core";

import type {
  TreeEntry,
  TreesRequest,
  TreeState,
} from "../../src/account/protocol.ts";
import {
  copyFrom,
  REVISION_TABLE,
  rowsStatement,
  SCHEMA_STATEMENT,
  schemaOf,
  STAGE_TABLE,
} from "../../src/account/tree-copy.ts";
import type { ServerDatabase } from "./database.ts";
import { TreeRefusedError } from "./refusal.ts";
import type { TreeHost } from "./tree-host.ts";

/** The list of the trees, beside the tables of Better Auth. */
const TREES_TABLE = `CREATE TABLE IF NOT EXISTS trees (
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL REFERENCES user(id),
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  ready INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
)`;
const TREES_INDEX =
  "CREATE INDEX IF NOT EXISTS trees_owner_idx ON trees (owner_id)";

type Asked<Op extends TreesRequest["op"]> = Omit<
  Extract<TreesRequest, { op: Op }>,
  "op"
>;

const SERVER_TABLES: SqlStatement[] = [
  {
    sql: `CREATE TABLE ${REVISION_TABLE} (id INTEGER PRIMARY KEY CHECK (id = 1), revision INTEGER NOT NULL)`,
  },
  { sql: `INSERT INTO ${REVISION_TABLE} (id, revision) VALUES (1, 1)` },
  {
    sql: `CREATE TABLE ${STAGE_TABLE} (key TEXT NOT NULL, part INTEGER NOT NULL, statements TEXT NOT NULL, PRIMARY KEY (key, part))`,
  },
];

const READ_REVISION: SqlStatement = {
  sql: `SELECT revision FROM ${REVISION_TABLE}`,
};

/**
 * Each tree is a database of its own, so what its owner writes there reaches
 * no other tree. That holds as long as no statement can open another
 * database or change how this one is run (ATTACH, PRAGMA, VACUUM).
 */
const ALLOWED =
  /^\s*(?:alter|create|delete|drop|insert|replace|update|with)\b/iu;

const assertAllowed = (statements: readonly SqlStatement[]): void => {
  if (!statements.every(({ sql }) => ALLOWED.test(sql))) {
    throw new TreeRefusedError("not-allowed");
  }
};

const isRevisionRefusal = (error: unknown): boolean =>
  error instanceof Error &&
  error.message.includes(`${REVISION_TABLE}.revision`);

const revisionOf = (value: unknown): number => {
  if (typeof value !== "number") {
    throw new TypeError("The tree has no revision.");
  }
  return value;
};

export interface Trees {
  prepare: () => Promise<void>;
  list: (ownerId: string) => Promise<TreeEntry[]>;
  create: (ownerId: string, name: string) => Promise<string>;
  fill: (
    ownerId: string,
    id: string,
    statements: readonly SqlStatement[]
  ) => Promise<void>;
  finish: (ownerId: string, id: string) => Promise<void>;
  read: (ownerId: string, id: string) => Promise<TreeState>;
  revision: (ownerId: string, id: string) => Promise<number>;
  stage: (ownerId: string, part: Asked<"stage">) => Promise<void>;
  /** Stores a change and returns the revision the tree is at then. */
  write: (ownerId: string, change: Asked<"write">) => Promise<number>;
  rename: (ownerId: string, id: string, name: string) => Promise<void>;
  remove: (ownerId: string, id: string) => Promise<void>;
}

const lookup = (ownerId: string, id: string, ready: 0 | 1): SqlStatement => ({
  params: [id, ownerId, ready],
  sql: "SELECT url FROM trees WHERE id = ? AND owner_id = ? AND ready = ?",
});
const changed = (ownerId: string, id: string): SqlStatement => ({
  params: [Date.now(), id, ownerId],
  sql: "UPDATE trees SET updated_at = ? WHERE id = ? AND owner_id = ? AND ready = 1",
});

/** The parts of a large change, as `stage` laid them down. */
const stagedStatements = async (
  tree: ServerDatabase,
  key: string
): Promise<SqlStatement[]> => {
  const { rows } = await tree.query({
    params: [key],
    sql: `SELECT statements FROM ${STAGE_TABLE} WHERE key = ? ORDER BY part`,
  });
  if (rows.length === 0) {
    // Swept away by a change of another device.
    throw new TreeRefusedError("changed-elsewhere");
  }
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `stage` wrote it
  return rows.flatMap(([part]) => JSON.parse(String(part)) as SqlStatement[]);
};

/** The trees of every account; each method acts for one owner only. */
export const createTrees = (
  accounts: ServerDatabase,
  host: TreeHost
): Trees => {
  /** Runs `work` on a tree of the owner. `sql` finds it and gives its `url`. */
  const onTree = async <T>(
    found: SqlStatement,
    work: (tree: ServerDatabase) => Promise<T>
  ): Promise<T> => {
    const { rows } = await accounts.query(found);
    const url = rows[0]?.[0];
    if (typeof url !== "string") {
      throw new TreeRefusedError("not-found");
    }
    const tree = host.open(url);
    try {
      return await work(tree);
    } finally {
      tree.close();
    }
  };
  return {
    create: async (ownerId, name) => {
      const id = crypto.randomUUID();
      const url = await host.create(id);
      const now = Date.now();
      await accounts.query({
        params: [id, ownerId, name, url, now, now],
        sql: "INSERT INTO trees (id, owner_id, name, url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
      });
      return id;
    },
    fill: async (ownerId, id, statements) => {
      assertAllowed(statements);
      await onTree(lookup(ownerId, id, 0), async (tree) => {
        await tree.fill(statements);
      });
    },
    finish: async (ownerId, id) => {
      await onTree(lookup(ownerId, id, 0), async (tree) => {
        await tree.batch(SERVER_TABLES);
      });
      await accounts.query({
        params: [Date.now(), id, ownerId],
        sql: "UPDATE trees SET ready = 1, updated_at = ? WHERE id = ? AND owner_id = ?",
      });
    },
    list: async (ownerId) => {
      const { rows } = await accounts.query({
        params: [ownerId],
        sql: "SELECT id, name, updated_at FROM trees WHERE owner_id = ? AND ready = 1 ORDER BY updated_at DESC",
      });
      return rows.map(([id, name, updatedAt]) => ({
        id: String(id),
        name: String(name),
        updatedAt: Number(updatedAt),
      }));
    },
    prepare: async () => {
      await accounts.batch([{ sql: TREES_TABLE }, { sql: TREES_INDEX }]);
    },
    read: async (ownerId, id) =>
      await onTree(lookup(ownerId, id, 1), async (tree) => {
        const schema = schemaOf(await tree.query(SCHEMA_STATEMENT));
        const [revision, ...rows] = await tree.readAll([
          READ_REVISION,
          ...schema.names.map(rowsStatement),
        ]);
        return {
          copy: copyFrom(schema, rows),
          revision: revisionOf(revision?.rows[0]?.[0]),
        };
      }),
    remove: async (ownerId, id) => {
      const { rows } = await accounts.query({
        params: [id, ownerId],
        sql: "SELECT id FROM trees WHERE id = ? AND owner_id = ?",
      });
      if (rows.length === 0) {
        throw new TreeRefusedError("not-found");
      }
      // The database first: a tree still listed can be deleted again.
      await host.remove(id);
      await accounts.query({
        params: [id, ownerId],
        sql: "DELETE FROM trees WHERE id = ? AND owner_id = ?",
      });
    },
    rename: async (ownerId, id, name) => {
      await accounts.query({
        params: [name, id, ownerId],
        sql: "UPDATE trees SET name = ? WHERE id = ? AND owner_id = ?",
      });
    },
    revision: async (ownerId, id) =>
      await onTree(lookup(ownerId, id, 1), async (tree) => {
        const { rows } = await tree.query(READ_REVISION);
        return revisionOf(rows[0]?.[0]);
      }),
    stage: async (ownerId, { id, key, part, statements }) => {
      // Looked at here, so that what is laid down may be run as it is.
      assertAllowed(statements);
      await onTree(lookup(ownerId, id, 1), async (tree) => {
        await tree.query({
          params: [key, part, JSON.stringify(statements)],
          sql: `INSERT INTO ${STAGE_TABLE} (key, part, statements) VALUES (?, ?, ?)`,
        });
      });
    },
    write: async (ownerId, { id, revision, staged, statements }) => {
      assertAllowed(statements);
      await onTree(lookup(ownerId, id, 1), async (tree) => {
        const parts = staged ? await stagedStatements(tree, staged) : [];
        try {
          await tree.batch([
            {
              // Another revision gives null, which the column refuses, and
              // with it the whole batch.
              params: [revision],
              sql: `UPDATE ${REVISION_TABLE} SET revision = CASE revision WHEN ? THEN revision + 1 END`,
            },
            ...parts,
            ...statements,
            // Also what another device laid down: it is behind now.
            { sql: `DELETE FROM ${STAGE_TABLE}` },
          ]);
        } catch (error) {
          throw isRevisionRefusal(error)
            ? new TreeRefusedError("changed-elsewhere")
            : error;
        }
      });
      await accounts.query(changed(ownerId, id));
      return revision + 1;
    },
  };
};
