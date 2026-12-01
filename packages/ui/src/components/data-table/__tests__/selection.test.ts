import { describe, expect, test } from "bun:test";

import {
  EMPTY_SELECTION,
  selectAll,
  selectForMenu,
  selectOnly,
  selectRow,
} from "../selection";

const PLAIN = { range: false, toggle: false };
const RANGE = { range: true, toggle: false };
const TOGGLE = { range: false, toggle: true };

const picked = (selection: { indexes: ReadonlySet<number> }): number[] =>
  [...selection.indexes].toSorted((a, b) => a - b);

describe("selectRow", () => {
  test("a plain press replaces the selection", () => {
    const next = selectRow(selectOnly(2), 5, PLAIN);
    expect(picked(next)).toEqual([5]);
    expect(next.anchor).toBe(5);
  });

  test("Shift selects from the anchor, in either direction", () => {
    expect(picked(selectRow(selectOnly(4), 6, RANGE))).toEqual([4, 5, 6]);
    const up = selectRow(selectOnly(4), 2, RANGE);
    expect(picked(up)).toEqual([2, 3, 4]);
    expect(up.anchor).toBe(4);
  });

  test("Cmd/Ctrl adds a row and removes it again", () => {
    const added = selectRow(selectOnly(1), 3, TOGGLE);
    expect(picked(added)).toEqual([1, 3]);
    expect(picked(selectRow(added, 1, TOGGLE))).toEqual([3]);
  });
});

describe("selectAll and selectForMenu", () => {
  test("select all covers every row, and none of an empty list", () => {
    expect(picked(selectAll(3))).toEqual([0, 1, 2]);
    expect(picked(selectAll(0))).toEqual([]);
  });

  test("a right-click keeps the selection it lands in", () => {
    const two = selectRow(selectOnly(1), 3, TOGGLE);
    expect(selectForMenu(two, 3)).toBe(two);
    expect(picked(selectForMenu(two, 7))).toEqual([7]);
    expect(picked(selectForMenu(EMPTY_SELECTION, 0))).toEqual([0]);
  });
});
