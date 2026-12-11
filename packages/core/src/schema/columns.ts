import { integer, text } from "drizzle-orm/sqlite-core";

/** One preserved GEDCOM substructure Urahn has no native field for. */
export interface GedcomExtensionNode {
  tag: string;
  value?: string;
  /** Pointer target as written in the source file, e.g. `@N12@`. */
  pointer?: string;
  children?: GedcomExtensionNode[];
  /**
   * Urahn reads this structure and everything under it (a `REFN`, an
   * address part, another program's family type) and keeps it only to
   * write it back as it was: it is not among the details Urahn keeps
   * without showing them.
   */
  read?: true;
  /**
   * Stands for a structure Urahn reads into its own fields: only the
   * children are kept, and export merges them back into that structure.
   */
  shell?: true;
}

/** Sync-ready base columns: UUIDv7 key, timestamps (ms), soft delete. */
export const baseColumns = () => ({
  id: text("id").primaryKey(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
  deletedAt: integer("deleted_at"),
});

/** Unknown/vendor GEDCOM tags, kept verbatim for lossless round trips. */
export const extensionsColumn = () =>
  text("extensions", { mode: "json" }).$type<GedcomExtensionNode[]>();

/**
 * A `HistoricalDate` is stored as its canonical string (see `dates/`), plus
 * two Julian Day Numbers bounding it for fast SQL sorting and age maths.
 */
export const dateColumns = () => ({
  dateValue: text("date_value"),
  dateSortMin: integer("date_sort_min"),
  dateSortMax: integer("date_sort_max"),
});

export const TARGET_KINDS = [
  "person",
  "name",
  "family",
  "family_child",
  "event",
  "place",
  "source",
  "citation",
  "media",
  "repository",
] as const;
export type TargetKind = (typeof TARGET_KINDS)[number];

export const TRANSCRIPTION_STATUSES = [
  "manual",
  "ai_draft",
  "verified",
] as const;
export type TranscriptionStatus = (typeof TRANSCRIPTION_STATUSES)[number];
