import { eq, getTableColumns } from "drizzle-orm";

import { toStatement } from "../db/client";
import type { UrahnDb } from "../db/client";
import { uuidv7 } from "../ids";
import type { SqlStatement, SqlValue } from "../ports";
import { posterDesigns } from "../schema";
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

/** Columns and the values they must have, for a write to several rows. */
export type RowMatch<T extends DomainTable> = Partial<
  Omit<T["$inferSelect"], "extensions">
>;

/** Timestamps (ms) a row brings along; a missing one is derived or "now". */
export interface RowStamps {
  createdAt?: number;
  updatedAt?: number;
}

export type WriteOptions = {
  /** Refresh search documents of touched records. Default true. */
  reindex?: boolean;
} & (
  | {
      /** Record before-images for undo. Off for bulk imports. Default true. */
      log?: boolean;
      step?: true;
    }
  | {
      log: false;
      /**
       * Count the write as a step of the change history, which says what a
       * backup lacks (`changeSteps`). Off only for what the project notes
       * for itself, such as the stand of an export (D-115), and then never
       * logged for undo either. Default true.
       */
      step: false;
    }
);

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
  sources: [{ kind: "source", sql: "= ?" }],
};

interface DriverColumn {
  name: string;
  mapToDriverValue: (value: unknown) => unknown;
}

/** A value as SQLite stores it (a boolean as 0 or 1, JSON as text). */
const driverValue = (column: DriverColumn, value: unknown): SqlValue => {
  const mapped = value === null ? null : column.mapToDriverValue(value);
  if (typeof mapped === "boolean") {
    return mapped ? 1 : 0;
  }
  if (
    mapped === null ||
    typeof mapped === "string" ||
    typeof mapped === "number"
  ) {
    return mapped;
  }
  throw new Error(`Column ${column.name} cannot be matched or set this way`);
};

/** `match` as a SQL condition on the columns of `table`. */
const matchFilter = <T extends DomainTable>(
  table: T,
  match: RowMatch<T>
): IdFilter => {
  const columns: Record<string, DriverColumn> = getTableColumns(table);
  const conditions: string[] = [];
  const params: SqlValue[] = [];
  for (const [key, value] of Object.entries(match)) {
    const column = columns[key];
    if (!column || value === undefined) {
      throw new Error(`Cannot match rows by "${key}"`);
    }
    if (value === null) {
      conditions.push(`${column.name} IS NULL`);
    } else {
      conditions.push(`${column.name} = ?`);
      params.push(driverValue(column, value));
    }
  }
  if (conditions.length === 0) {
    throw new Error("A match needs at least one column");
  }
  return { params, sql: conditions.join(" AND ") };
};

/** `match`, for the rows that are not deleted. */
const liveFilter = <T extends DomainTable>(
  table: T,
  match: RowMatch<T>
): IdFilter => {
  const { sql, params } = matchFilter(table, match);
  return { params, sql: `(${sql}) AND deleted_at IS NULL` };
};

const SEQUENCE_WIDTH = 6;
/** SQLite's default limit is 32766 bound parameters per statement. */
const MAX_PARAMS_PER_STATEMENT = 30_000;
/** Values of one change log row. */
const LOG_PARAMS = 5;

/**
 * One atomic user action in the making. Commands only know this contract;
 * behind it is either the database (`SqlTx`) or a draft that is kept in
 * memory until its page saves (`DraftTx`).
 */
export interface Tx {
  readonly id: string;
  readonly now: number;
  /** Inserts a row; returns its id (generated unless given). */
  insert: <T extends DomainTable>(table: T, values: InsertValues<T>) => string;
  /** Bulk insert without change log; ids must be provided by the caller. */
  insertMany: <T extends DomainTable>(
    table: T,
    rows: readonly (InsertValues<T> & { id: string })[],
    stamps?: ReadonlyMap<string, RowStamps>
  ) => void;
  update: <T extends DomainTable>(
    table: T,
    id: string,
    patch: PatchValues<T>
  ) => void;
  /** Changes every live row whose columns have the given values. */
  updateMatching: <T extends DomainTable>(
    table: T,
    match: RowMatch<T>,
    patch: PatchValues<T>
  ) => void;
  /** Soft-deletes one row. */
  remove: (table: DomainTable, id: string) => void;
  /** Soft-deletes every live row whose columns have the given values. */
  removeMatching: <T extends DomainTable>(table: T, match: RowMatch<T>) => void;
  /** Soft-deletes all live rows matching a raw condition on `table`. */
  removeWhere: (table: DomainTable, where: IdFilter) => void;
  /** Soft-deletes citation links, media links and notes of a record. */
  removeLinksTo: (kind: TargetKind, id: string) => void;
  /**
   * Has every kept design say `toId` wherever it says `fromId`: around
   * whom it is, whom it marks and whom it leaves out.
   */
  repointDesigns: (fromId: string, toId: string) => void;
  setMeta: (key: string, value: string) => void;
  /** Escape hatch for statements the helpers do not cover. */
  raw: (statement: SqlStatement) => void;
  /** Marks a search document as stale even without a direct write. */
  reindexLater: (kind: SearchKind, id: string) => void;
}

/**
 * Collects the statements of one atomic user action. Nothing touches the
 * database until `TreeStore.write` sends the whole batch.
 */
export class SqlTx implements Tx {
  readonly id = uuidv7();
  readonly now: number;
  private readonly db: UrahnDb;
  private readonly options: { log: boolean; reindex: boolean };
  private readonly statements: SqlStatement[] = [];
  private readonly reindex = new Map<string, SqlStatement[]>();
  private sequence = 0;

  constructor(db: UrahnDb, now: number, options: WriteOptions = {}) {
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

  /**
   * A row is never changed before it was created, whatever a file says.
   * Without a known change it was changed now, by being written: a known
   * creation then stays apart from it and is not taken for the change.
   */
  private stampsOf(known: RowStamps | undefined): Required<RowStamps> {
    const updatedAt = known?.updatedAt ?? this.now;
    const createdAt = Math.min(known?.createdAt ?? updatedAt, updatedAt);
    return { createdAt, updatedAt };
  }

  /**
   * Bulk insert; ids must be provided by the caller. Logged for undo like
   * single inserts when the write is (an import is not). `stamps` gives
   * rows the creation and change times they bring along (an import);
   * every other row is stamped with now.
   */
  insertMany<T extends DomainTable>(
    table: T,
    rows: readonly (InsertValues<T> & { id: string })[],
    stamps?: ReadonlyMap<string, RowStamps>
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
        .map((row) => ({ ...row, ...this.stampsOf(stamps?.get(row.id)) }));
      this.statements.push(
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- generic table: rows are typed at the call site by InsertValues<T>
        toStatement(this.db.insert(table).values(chunk as never))
      );
    }
    this.logInserts(table, rows);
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

  updateMatching<T extends DomainTable>(
    table: T,
    match: RowMatch<T>,
    patch: PatchValues<T>
  ): void {
    const live = liveFilter(table, match);
    this.logBefore(table, "update", live);
    const columns: Record<
      string,
      { name: string; mapToDriverValue: (value: unknown) => unknown }
    > = getTableColumns(table);
    const assignments: string[] = [];
    const params: SqlValue[] = [];
    for (const [key, value] of Object.entries({
      ...patch,
      updatedAt: this.now,
    })) {
      const column = columns[key];
      if (column && value !== undefined) {
        assignments.push(`${column.name} = ?`);
        params.push(driverValue(column, value));
      }
    }
    this.statements.push({
      params: [...params, ...live.params],
      sql: `UPDATE ${tableInfo(table).name} SET ${assignments.join(", ")} WHERE ${live.sql}`,
    });
  }

  removeMatching<T extends DomainTable>(table: T, match: RowMatch<T>): void {
    const { sql, params } = matchFilter(table, match);
    this.removeWhere(table, { params, sql });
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

  /** Soft-deletes citation links, media links and notes of a record. */
  removeLinksTo(kind: TargetKind, id: string): void {
    for (const table of LINK_TABLES) {
      this.removeWhere(table, {
        params: [kind, id],
        sql: "target_kind = ? AND target_id = ?",
      });
    }
  }

  repointDesigns(fromId: string, toId: string): void {
    const names = {
      params: [fromId, fromId],
      sql: "deleted_at IS NULL AND (person_id = ? OR instr(settings, ?) > 0)",
    };
    this.logBefore(posterDesigns, "update", names);
    // An id stands in the settings as a value and as a key; no other text
    // there can look like one.
    this.statements.push({
      params: [fromId, toId, fromId, toId, this.now, ...names.params],
      sql: `UPDATE ${tableInfo(posterDesigns).name}
        SET person_id = replace(person_id, ?, ?), settings = replace(settings, ?, ?), updated_at = ?
        WHERE ${names.sql}`,
    });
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
    this.logInserts(table, [{ id }]);
  }

  /** Inserts for the undo history, in statements of bounded size. */
  private logInserts(
    table: DomainTable,
    rows: readonly { id: string }[]
  ): void {
    if (!this.options.log) {
      return;
    }
    const { name } = tableInfo(table);
    const chunkSize = Math.floor(MAX_PARAMS_PER_STATEMENT / LOG_PARAMS);
    for (let start = 0; start < rows.length; start += chunkSize) {
      const chunk = rows.slice(start, start + chunkSize);
      this.statements.push({
        params: chunk.flatMap(({ id }) => [
          this.nextLogPrefix() + id,
          this.now,
          this.id,
          name,
          id,
        ]),
        sql: `INSERT INTO change_log (id, at, transaction_id, table_name, entity_id, operation, before)
        VALUES ${chunk.map(() => "(?, ?, ?, ?, ?, 'insert', NULL)").join(", ")}`,
      });
    }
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
