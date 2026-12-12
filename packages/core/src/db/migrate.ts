import type { DatabaseAdapter, SqlStatement } from "../ports";
import { KnownProblemError } from "../problem";
import { MIGRATIONS } from "./migrations.generated";

export interface Migration {
  id: string;
  statements: string[];
}

const BOOKKEEPING_TABLE = `CREATE TABLE IF NOT EXISTS tilia_migrations (
  id TEXT PRIMARY KEY NOT NULL,
  applied_at INTEGER NOT NULL
)`;

/**
 * Applies all pending migrations, each one atomically. Returns their ids.
 * A database that already holds a migration not in `migrations` comes from
 * a newer Urahn: it is refused (`KnownProblemError` "newer-version"), since
 * this version would read and write it as if its newer columns and tables
 * were not there.
 */
export const migrate = async (
  db: DatabaseAdapter,
  migrations: readonly Migration[] = MIGRATIONS
): Promise<string[]> => {
  // A start with nothing pending writes nothing: a write costs a transaction.
  const bookkeeping = await db.query({
    sql: "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'tilia_migrations'",
  });
  let applied = new Set<string>();
  if (bookkeeping.rows.length === 0) {
    await db.batch([{ sql: BOOKKEEPING_TABLE }]);
  } else {
    const { rows } = await db.query({ sql: "SELECT id FROM tilia_migrations" });
    applied = new Set(rows.map((row) => String(row[0])));
  }
  const known = new Set(migrations.map((migration) => migration.id));
  if ([...applied].some((id) => !known.has(id))) {
    throw new KnownProblemError("newer-version");
  }
  const newlyApplied: string[] = [];
  for (const migration of migrations) {
    if (applied.has(migration.id)) {
      continue;
    }
    const statements: SqlStatement[] = migration.statements.map((sql) => ({
      sql,
    }));
    statements.push({
      params: [migration.id, Date.now()],
      sql: "INSERT INTO tilia_migrations (id, applied_at) VALUES (?, ?)",
    });
    await db.batch(statements);
    newlyApplied.push(migration.id);
  }
  return newlyApplied;
};

const KNOWN_IDS = new Set(MIGRATIONS.map((migration) => migration.id));

/** Whether this version of Urahn knows the migration `id`. */
export const isKnownMigration = (id: string): boolean => KNOWN_IDS.has(id);

/** Id of the newest known migration; stored in `.urahn` manifests. */
export const latestMigrationId = (): string => MIGRATIONS.at(-1)?.id ?? "";
