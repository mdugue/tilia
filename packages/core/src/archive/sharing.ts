import { getTableName } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/sqlite-core";

import type { SqlStatement } from "../ports";
import type { TargetKind } from "../schema";
import {
  citations,
  families,
  familyChildren,
  mediaItems,
  personNames,
  persons,
  places,
  posterDesigns,
  repositories,
  sources,
  events,
} from "../schema";
import { META_KEYS } from "../store/meta-keys";
import { rebuildSearchStatements } from "../store/search";
import { DOMAIN_TABLES, LINK_TABLES } from "../store/tables";
import type { DomainTable } from "../store/tables";

/** The table a polymorphic link (`target_kind`, `target_id`) points into. */
const TARGET_TABLES: Record<TargetKind, DomainTable> = {
  citation: citations,
  event: events,
  family: families,
  family_child: familyChildren,
  media: mediaItems,
  name: personNames,
  person: persons,
  place: places,
  repository: repositories,
  source: sources,
};

/**
 * Removing a row can leave a row pointing at it, and removing that one
 * the next: a link to a citation of a source. Three rounds reach the
 * deepest chain in the schema (source, citation, citation link).
 */
const REPAIR_ROUNDS = 3;

/** A reference that points nowhere is emptied, or its row goes. */
const danglingReferences = (): SqlStatement[] =>
  DOMAIN_TABLES.flatMap((table) => {
    const name = getTableName(table);
    return getTableConfig(table).foreignKeys.flatMap((key) => {
      const { columns, foreignTable } = key.reference();
      return columns.map((column): SqlStatement => {
        const target = getTableName(foreignTable);
        const nowhere = `${column.name} IS NOT NULL AND ${column.name} NOT IN (SELECT id FROM ${target})`;
        return column.notNull
          ? { sql: `DELETE FROM ${name} WHERE ${nowhere}` }
          : {
              sql: `UPDATE ${name} SET ${column.name} = NULL WHERE ${nowhere}`,
            };
      });
    });
  });

/** References the schema declares without a foreign key, emptied alike. */
const UNDECLARED_REFERENCES: readonly [DomainTable, string, DomainTable][] = [
  [places, "parent_id", places],
  [persons, "primary_media_id", mediaItems],
  [mediaItems, "derived_from_id", mediaItems],
];

const undeclaredReferences = (): SqlStatement[] => [
  ...UNDECLARED_REFERENCES.map(([table, column, target]): SqlStatement => ({
    sql: `UPDATE ${getTableName(table)} SET ${column} = NULL
          WHERE ${column} IS NOT NULL
          AND ${column} NOT IN (SELECT id FROM ${getTableName(target)})`,
  })),
  {
    params: [META_KEYS.homePersonId],
    sql: "DELETE FROM tree_meta WHERE key = ? AND value NOT IN (SELECT id FROM persons)",
  },
];

/** Citation links, media links and notes whose record is gone. */
const danglingLinks = (): SqlStatement[] =>
  LINK_TABLES.flatMap((table) =>
    Object.entries(TARGET_TABLES).map(([kind, target]): SqlStatement => ({
      params: [kind],
      sql: `DELETE FROM ${getTableName(table)} WHERE target_kind = ?
          AND target_id NOT IN (SELECT id FROM ${getTableName(target)})`,
    }))
  );

/**
 * What leaves a copy of a project before it is passed on to someone else:
 * the designs kept in Gestalten (work of whoever made them, not part of the
 * tree), the deleted records (kept for undo, never removed in the project), the
 * change history with the earlier state of every changed record, and the
 * words of removed records in the search index (built anew, then compacted). The steps themselves
 * (`change_steps`: an id and a time each) stay, since they name the state
 * the copy is at. One batch; `VACUUM` afterwards drops the freed pages.
 */
export const sharingPruneStatements = (): SqlStatement[] => {
  const repair = [
    ...danglingReferences(),
    ...undeclaredReferences(),
    ...danglingLinks(),
  ];
  return [
    // The rows are removed parent first; the checks wait for the commit.
    { sql: "PRAGMA defer_foreign_keys = ON" },
    ...DOMAIN_TABLES.map((table): SqlStatement => ({
      sql: `DELETE FROM ${getTableName(table)} WHERE deleted_at IS NOT NULL`,
    })),
    ...Array.from({ length: REPAIR_ROUNDS }, () => repair).flat(),
    { sql: `DELETE FROM ${getTableName(posterDesigns)}` },
    { sql: "DELETE FROM change_log" },
    ...rebuildSearchStatements(),
    { sql: "INSERT INTO search_index (search_index) VALUES ('optimize')" },
  ];
};
