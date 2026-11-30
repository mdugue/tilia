import type { DatabaseAdapter, SqlStatement } from "../ports";
import { MIGRATIONS } from "./migrations.generated";

export interface Migration {
  id: string;
  statements: string[];
}

const BOOKKEEPING_TABLE = `CREATE TABLE IF NOT EXISTS tilia_migrations (
  id TEXT PRIMARY KEY NOT NULL,
  applied_at INTEGER NOT NULL
)`;

/** Applies all pending migrations, each one atomically. Returns their ids. */
export const migrate = async (
  db: DatabaseAdapter,
  migrations: readonly Migration[] = MIGRATIONS
): Promise<string[]> => {
  await db.batch([{ sql: BOOKKEEPING_TABLE }]);
  const { rows } = await db.query({ sql: "SELECT id FROM tilia_migrations" });
  const applied = new Set(rows.map((row) => String(row[0])));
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

/** Id of the newest known migration; stored in `.tilia` manifests. */
export const latestMigrationId = (): string => MIGRATIONS.at(-1)?.id ?? "";
