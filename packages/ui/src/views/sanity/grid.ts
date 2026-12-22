/*
 * The rows of a comparison: what is compared on the left, then one column
 * for each of the records. Shared by persons, places, sources and archives.
 */

/** The value that leads after merging. */
export const KEPT = "bg-accent-soft";
export const ROW =
  "grid grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1fr)] gap-1 sm:grid-cols-[8rem_minmax(0,1fr)_minmax(0,1fr)]";
/** The same for more than two records: their values stand in one column. */
export const STACKED_ROW =
  "grid grid-cols-[4.5rem_minmax(0,1fr)] gap-1 sm:grid-cols-[8rem_minmax(0,1fr)]";
export const LABEL =
  "text-muted-foreground py-1.5 pe-1 text-xs hyphens-auto break-words sm:text-sm";
export const CELL =
  "flex min-w-0 items-start gap-2 rounded-md px-2 py-1.5 text-sm";
