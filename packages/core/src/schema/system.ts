import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** Project-level key/value settings (name, home person, GEDCOM header, ...). */
export const treeMeta = sqliteTable("tree_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const CHANGE_OPERATIONS = [
  "insert",
  "update",
  "delete",
  "restore",
] as const;
export type ChangeOperation = (typeof CHANGE_OPERATIONS)[number];

/**
 * Local change log: one row per changed record, grouped by user action.
 * It drives the change history (undo / redo) and is the hook for a later
 * sync engine.
 */
export const changeLog = sqliteTable(
  "change_log",
  {
    id: text("id").primaryKey(),
    at: integer("at").notNull(),
    /** Groups all rows written by one user action. */
    transactionId: text("transaction_id").notNull(),
    tableName: text("table_name").notNull(),
    entityId: text("entity_id").notNull(),
    operation: text("operation", { enum: CHANGE_OPERATIONS }).notNull(),
    /** Row state before the change (JSON), `null` for inserts. */
    before: text("before", { mode: "json" }).$type<Record<string, unknown>>(),
    /** Row state after the change; filled in when the change is undone. */
    after: text("after", { mode: "json" }).$type<Record<string, unknown>>(),
    /** Set while the change is undone (and can be redone). */
    undoneAt: integer("undone_at"),
  },
  (table) => [
    index("change_log_entity_idx").on(table.tableName, table.entityId),
    index("change_log_transaction_idx").on(table.transactionId),
  ]
);

/**
 * One row per stored user action, kept for good: it answers how much a
 * project has changed since a moment (the backup status). Unlike the change
 * log it also holds what was stored without being logged, and it keeps a
 * step whose log rows are gone (dropped by a new action after an undo, or
 * pruned as too old). It has no index: the one question asked of it reads
 * every row, which takes a few milliseconds for the steps of many years.
 */
export const changeSteps = sqliteTable("change_steps", {
  /** The `transaction_id` of the step's rows in the change log. */
  id: text("id").primaryKey(),
  at: integer("at").notNull(),
  /**
   * When the step was undone and redone, in order (JSON array of epoch ms).
   * An odd number of entries means it is undone now.
   */
  toggles: text("toggles", { mode: "json" })
    .$type<number[]>()
    .notNull()
    .default(sql`'[]'`),
});
