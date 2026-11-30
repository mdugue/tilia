import { eq } from "drizzle-orm";

import { toStatement } from "../db/client";
import type { TiliaDb } from "../db/client";
import { uuidv7 } from "../ids";
import type { SqlStatement, SqlValue } from "../ports";
import type { TargetKind } from "../schema";
import { reindexStatements } from "./search";
import type { IdFilter, SearchKind } from "./search";
import { LINK_TABLES, tableInfo } from "./tables";
import type { DomainTable } from "./tables";

type Managed = "id" | "createdAt" | "updatedAt" | "deletedAt";

export type InsertValues<T extends DomainTable> = Omit<
  T["$inferInsert"],
  Managed
> & { id?: string };

export type PatchValues<T extends DomainTable> = Partial<
  Omit<T["$inferInsert"], Managed>
>;

export interface WriteOptions {
  /** Record before-images for undo. Off for bulk imports. Default true. */
  log?: boolean;
  /** Refresh search documents of touched records. Default true. */
  reindex?: boolean;
}

/** How a write to a table maps to the search documents it affects. */
const REINDEX_RULES: Record<string, { kind: SearchKind; sql: string }[]> = {
  citations: [{ kind: "citation", sql: "= ?" }],
  event_participants: [
    {
      kind: "person",
      sql: "IN (SELECT person_id FROM event_participants WHERE id = ?)",
    },
  ],
  events: [
    {
      kind: "person",
      sql: "IN (SELECT person_id FROM event_participants WHERE event_id = ?)",
    },
  ],
  media_items: [{ kind: "media", sql: "= ?" }],
  person_names: [
    {
      kind: "person",
      sql: "IN (SELECT person_id FROM person_names WHERE id = ?)",
    },
  ],
  persons: [{ kind: "person", sql: "= ?" }],
  place_names: [
    {
      kind: "place",
      sql: "IN (SELECT place_id FROM place_names WHERE id = ?)",
    },
  ],
  places: [{ kind: "place", sql: "= ?" }],
  repositories: [{ kind: "repository", sql: "= ?" }],
  research_notes: [{ kind: "note", sql: "= ?" }],
  research_tasks: [{ kind: "task", sql: "= ?" }],
  sources: [{ kind: "source", sql: "= ?" }],
};

const SEQUENCE_WIDTH = 6;
/** SQLite's default limit is 32766 bound parameters per statement. */
const MAX_PARAMS_PER_STATEMENT = 30_000;

/**
 * Collects the statements of one atomic user action. Nothing touches the
 * database until `TreeStore.write` sends the whole batch.
 */
export class Tx {
  readonly id = uuidv7();
  readonly now: number;
  private readonly db: TiliaDb;
  private readonly options: Required<WriteOptions>;
  private readonly statements: SqlStatement[] = [];
  private readonly reindex = new Map<string, SqlStatement[]>();
  private sequence = 0;

  constructor(db: TiliaDb, now: number, options: WriteOptions = {}) {
    this.db = db;
    this.now = now;
    this.options = {
      log: options.log ?? true,
      reindex: options.reindex ?? true,
    };
  }

  /** Inserts a row; returns its id (generated unless given). */
  insert<T extends DomainTable>(table: T, values: InsertValues<T>): string {
    const id = values.id ?? uuidv7();
    const row = { ...values, createdAt: this.now, id, updatedAt: this.now };
    this.statements.push(
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- generic table: values are typed at the call site by InsertValues<T>
      toStatement(this.db.insert(table).values(row as never))
    );
    this.logInsert(table, id);
    this.touch(table, id);
    return id;
  }

  /** Bulk insert without change log; ids must be provided by the caller. */
  insertMany<T extends DomainTable>(
    table: T,
    rows: readonly (InsertValues<T> & { id: string })[]
  ): void {
    if (rows.length === 0) {
      return;
    }
    const perRow = tableInfo(table).columns.length;
    const chunkSize = Math.max(
      1,
      Math.floor(MAX_PARAMS_PER_STATEMENT / perRow)
    );
    for (let start = 0; start < rows.length; start += chunkSize) {
      const chunk = rows
        .slice(start, start + chunkSize)
        .map((row) => ({ ...row, createdAt: this.now, updatedAt: this.now }));
      this.statements.push(
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- generic table: rows are typed at the call site by InsertValues<T>
        toStatement(this.db.insert(table).values(chunk as never))
      );
    }
  }

  update<T extends DomainTable>(
    table: T,
    id: string,
    patch: PatchValues<T>
  ): void {
    this.logBefore(table, "update", { params: [id], sql: "id = ?" });
    const values = { ...patch, updatedAt: this.now };
    this.statements.push(
      toStatement(
        this.db
          .update(table)
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- generic table: patch is typed at the call site by PatchValues<T>
          .set(values as never)
          .where(eq(table.id, id))
      )
    );
    this.touch(table, id);
  }

  /** Soft-deletes one row. */
  remove(table: DomainTable, id: string): void {
    this.touch(table, id);
    this.removeWhere(table, { params: [id], sql: "id = ?" });
  }

  /** Soft-deletes all live rows matching a raw condition on `table`. */
  removeWhere(table: DomainTable, where: IdFilter): void {
    const { name } = tableInfo(table);
    const live = {
      params: where.params,
      sql: `(${where.sql}) AND deleted_at IS NULL`,
    };
    this.logBefore(table, "delete", live);
    this.statements.push({
      params: [this.now, this.now, ...live.params],
      sql: `UPDATE ${name} SET deleted_at = ?, updated_at = ? WHERE ${live.sql}`,
    });
  }

  /** Soft-deletes citation links, media links, notes and tasks of a record. */
  removeLinksTo(kind: TargetKind, id: string): void {
    for (const table of LINK_TABLES) {
      this.removeWhere(table, {
        params: [kind, id],
        sql: "target_kind = ? AND target_id = ?",
      });
    }
  }

  setMeta(key: string, value: string): void {
    this.statements.push({
      params: [key, value, this.now],
      sql: `INSERT INTO tree_meta (key, value, updated_at) VALUES (?, ?, ?)
        ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    });
  }

  /** Escape hatch for statements the helpers do not cover. */
  raw(statement: SqlStatement): void {
    this.statements.push(statement);
  }

  /** Marks a search document as stale even without a direct write. */
  reindexLater(kind: SearchKind, id: string): void {
    if (this.options.reindex) {
      this.reindex.set(
        `${kind}:${id}`,
        reindexStatements(kind, { params: [id], sql: "= ?" })
      );
    }
  }

  get isEmpty(): boolean {
    return this.statements.length === 0;
  }

  /** All statements in execution order: writes first, then reindexing. */
  build(): SqlStatement[] {
    return [...this.statements, ...[...this.reindex.values()].flat()];
  }

  private nextLogPrefix(): string {
    this.sequence += 1;
    return `${this.id}:${String(this.sequence).padStart(SEQUENCE_WIDTH, "0")}:`;
  }

  private logInsert(table: DomainTable, id: string): void {
    if (!this.options.log) {
      return;
    }
    this.statements.push({
      params: [
        this.nextLogPrefix() + id,
        this.now,
        this.id,
        tableInfo(table).name,
        id,
      ],
      sql: `INSERT INTO change_log (id, at, transaction_id, table_name, entity_id, operation, before)
        VALUES (?, ?, ?, ?, ?, 'insert', NULL)`,
    });
  }

  private logBefore(
    table: DomainTable,
    operation: "update" | "delete",
    where: IdFilter
  ): void {
    if (!this.options.log) {
      return;
    }
    const { name, columns } = tableInfo(table);
    const image = columns.map((column) => `'${column}', ${column}`).join(", ");
    const params: SqlValue[] = [
      this.nextLogPrefix(),
      this.now,
      this.id,
      name,
      operation,
      ...where.params,
    ];
    this.statements.push({
      params,
      sql: `INSERT INTO change_log (id, at, transaction_id, table_name, entity_id, operation, before)
        SELECT ? || id, ?, ?, ?, id, ?, json_object(${image}) FROM ${name} WHERE ${where.sql}`,
    });
  }

  private touch(table: DomainTable, id: string): void {
    if (!this.options.reindex) {
      return;
    }
    const { name } = tableInfo(table);
    for (const rule of REINDEX_RULES[name] ?? []) {
      this.reindex.set(
        `${name}:${rule.kind}:${id}`,
        reindexStatements(rule.kind, { params: [id], sql: rule.sql })
      );
    }
  }
}
