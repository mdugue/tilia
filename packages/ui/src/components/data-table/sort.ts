export type SortDirection = "asc" | "desc";

export interface SortState {
  columnId: string;
  direction: SortDirection;
}

export type SortValue = string | number | null | undefined;

export interface SortableColumn<Row> {
  id: string;
  sortValue?: (row: Row) => SortValue;
}

/** First click sorts ascending, a second click on the same column flips. */
export const nextSort = (
  current: SortState | null,
  columnId: string
): SortState => ({
  columnId,
  direction:
    current?.columnId === columnId && current.direction === "asc"
      ? "desc"
      : "asc",
});

const isMissing = (value: SortValue): value is null | undefined | "" =>
  value === null || value === undefined || value === "";

export const compareSortValues = (
  a: string | number,
  b: string | number,
  collator: Intl.Collator
): number =>
  typeof a === "number" && typeof b === "number"
    ? a - b
    : collator.compare(String(a), String(b));

/**
 * Stable sort by one column. Rows without a value always come last, in
 * either direction. Returns the input unchanged when nothing sorts.
 */
export const sortRows = <Row>(
  rows: readonly Row[],
  columns: readonly SortableColumn<Row>[],
  sort: SortState | null,
  locale = "de"
): readonly Row[] => {
  const sortValue = sort
    ? columns.find((column) => column.id === sort.columnId)?.sortValue
    : undefined;
  if (!(sort && sortValue)) {
    return rows;
  }
  const collator = new Intl.Collator(locale, {
    numeric: true,
    sensitivity: "base",
  });
  const sign = sort.direction === "asc" ? 1 : -1;
  const present: { row: Row; value: string | number }[] = [];
  const missing: Row[] = [];
  for (const row of rows) {
    const value = sortValue(row);
    if (isMissing(value)) {
      missing.push(row);
    } else {
      present.push({ row, value });
    }
  }
  const sorted = present.toSorted(
    (a, b) => sign * compareSortValues(a.value, b.value, collator)
  );
  return [...sorted.map((entry) => entry.row), ...missing];
};

const KEY_STEPS: Record<string, (index: number, page: number) => number> = {
  ArrowDown: (index) => index + 1,
  ArrowUp: (index) => index - 1,
  End: () => Number.POSITIVE_INFINITY,
  Home: () => 0,
  PageDown: (index, page) => index + page,
  PageUp: (index, page) => index - page,
};

/** Row a navigation key moves to, or `null` when the key does not move. */
export const moveRowIndex = (
  key: string,
  index: number,
  count: number,
  page: number
): number | null => {
  const step = KEY_STEPS[key];
  if (!step || count === 0) {
    return null;
  }
  return Math.min(Math.max(step(index, page), 0), count - 1);
};

/** Virtual range that always contains the row holding the tab stop. */
export const withActiveIndex = (
  indexes: readonly number[],
  active: number,
  count: number
): number[] => {
  if (active < 0 || active >= count || indexes.includes(active)) {
    return [...indexes];
  }
  return [...indexes, active].toSorted((a, b) => a - b);
};
