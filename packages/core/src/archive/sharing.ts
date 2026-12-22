import { getTableName } from "drizzle-orm";

import type { SqlStatement } from "../ports";
import { posterDesigns } from "../schema";
import { BELONGINGS, MENTIONS, sqlColumn } from "../store/relations";
import { rebuildSearchStatements } from "../store/search";
import { META_KEYS } from "../store/store";
import { DOMAIN_TABLES } from "../store/tables";

/**
 * Removing the deleted rows can leave a row that belongs to one of them (a
 * file of an older version of Urahn did not take all of it along): it goes
 * too, and what only mentions one is emptied.
 */
const repairStatements = (): SqlStatement[] => [
  ...BELONGINGS.map(({ column, except, of, only, table }): SqlStatement => {
    const conditions = [
      `${sqlColumn(table, column)} NOT IN (SELECT id FROM ${getTableName(of)})`,
    ];
    if (only) {
      conditions.push(`${sqlColumn(table, only.column)} = ?`);
    }
    if (except) {
      conditions.push(`${sqlColumn(table, except.column)} <> ?`);
    }
    return {
      params: [only, except].flatMap((match) => (match ? [match.value] : [])),
      sql: `DELETE FROM ${getTableName(table)} WHERE ${conditions.join(" AND ")}`,
    };
  }),
  ...MENTIONS.map(({ column, of, table }): SqlStatement => {
    const name = sqlColumn(table, column);
    return {
      sql: `UPDATE ${getTableName(table)} SET ${name} = NULL
          WHERE ${name} NOT IN (SELECT id FROM ${getTableName(of)})`,
    };
  }),
  {
    params: [META_KEYS.homePersonId],
    sql: "DELETE FROM tree_meta WHERE key = ? AND value NOT IN (SELECT id FROM persons)",
  },
];

/**
 * What leaves a copy of a project before it is passed on to someone else:
 * the designs kept in Gestalten (work of whoever made them, not part of the
 * tree), the deleted records (kept for undo, never removed in the project), the
 * change history with the earlier state of every changed record, and the
 * words of removed records in the search index (built anew, then compacted). The steps themselves
 * (`change_steps`: an id and a time each) stay, since they name the state
 * the copy is at. One batch; `VACUUM` afterwards drops the freed pages.
 */
export const sharingPruneStatements = (): SqlStatement[] => [
  // The rows are removed parent first; the checks wait for the commit.
  { sql: "PRAGMA defer_foreign_keys = ON" },
  ...DOMAIN_TABLES.map((table): SqlStatement => ({
    sql: `DELETE FROM ${getTableName(table)} WHERE deleted_at IS NOT NULL`,
  })),
  ...repairStatements(),
  { sql: `DELETE FROM ${getTableName(posterDesigns)}` },
  { sql: "DELETE FROM change_log" },
  ...rebuildSearchStatements(),
  { sql: "INSERT INTO search_index (search_index) VALUES ('optimize')" },
];
