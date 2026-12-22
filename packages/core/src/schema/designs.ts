import { index, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { baseColumns } from "./columns";

/** Whom a poster can show, seen from its person. */
export const DESIGN_PARTS = [
  "ancestors",
  "descendants",
  "both",
  "everyone",
] as const;

/**
 * A poster or card someone wanted to keep (D-148): how it is designed, not
 * the drawing itself, so it always shows the tree as it is now. It is work
 * of whoever designed it: a backup carries it, a copy to pass on does not
 * (`sharingPruneStatements`), and a GEDCOM file has no place for it.
 */
export const posterDesigns = sqliteTable(
  "poster_designs",
  {
    ...baseColumns(),
    /** Given by the user; `null` while it goes by what it shows. */
    name: text("name"),
    /**
     * Around whom. No foreign key: a poster of everyone outlives the person
     * it was opened around.
     */
    personId: text("person_id").notNull(),
    /** The kind and part, as in the poster's address. */
    kind: text("kind").notNull(),
    part: text("part", { enum: DESIGN_PARTS }).notNull(),
    /** Everything else chosen; only Gestalten reads it. */
    settings: text("settings", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull(),
    /** A small picture (`data:` URL) of how it looked when it was kept. */
    preview: text("preview"),
  },
  (table) => [index("poster_designs_person_idx").on(table.personId)]
);
