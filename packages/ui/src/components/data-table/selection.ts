/** The selected rows of a list, by position, and where a range starts. */
export interface RowSelection {
  indexes: ReadonlySet<number>;
  anchor: number;
}

export const EMPTY_SELECTION: RowSelection = { anchor: 0, indexes: new Set() };

export const selectOnly = (index: number): RowSelection => ({
  anchor: index,
  indexes: new Set([index]),
});

const rangeBetween = (from: number, to: number): Set<number> => {
  const indexes = new Set<number>();
  for (
    let index = Math.min(from, to);
    index <= Math.max(from, to);
    index += 1
  ) {
    indexes.add(index);
  }
  return indexes;
};

export interface SelectModifiers {
  /** Shift: everything from the anchor to this row. */
  range: boolean;
  /** Cmd on macOS, Ctrl elsewhere: add or remove this row. */
  toggle: boolean;
}

/**
 * The selection after a press on a row or a move of the keyboard cursor,
 * as in a file manager: plain replaces, Shift extends from the anchor,
 * Cmd/Ctrl toggles one row.
 */
export const selectRow = (
  selection: RowSelection,
  index: number,
  { range, toggle }: SelectModifiers
): RowSelection => {
  if (range) {
    return {
      anchor: selection.anchor,
      indexes: rangeBetween(selection.anchor, index),
    };
  }
  if (!toggle) {
    return selectOnly(index);
  }
  const indexes = new Set(selection.indexes);
  if (!indexes.delete(index)) {
    indexes.add(index);
  }
  return { anchor: index, indexes };
};

export const selectAll = (count: number): RowSelection =>
  count === 0
    ? EMPTY_SELECTION
    : { anchor: 0, indexes: rangeBetween(0, count - 1) };

/** A right-click keeps a selection it lands in and replaces any other. */
export const selectForMenu = (
  selection: RowSelection,
  index: number
): RowSelection =>
  selection.indexes.has(index) ? selection : selectOnly(index);
