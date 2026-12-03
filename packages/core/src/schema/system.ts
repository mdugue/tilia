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
    /** When the change was last redone; it is in effect again from then. */
    redoneAt: integer("redone_at"),
  },
  (table) => [
    index("change_log_entity_idx").on(table.tableName, table.entityId),
    index("change_log_transaction_idx").on(table.transactionId),
    // What changed since a moment (the backup status) is asked after every
    // stored change.
    index("change_log_at_idx").on(table.at),
  ]
);
