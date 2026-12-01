import { describe, expect, test } from "bun:test";

import { neighboursOf, rememberOrder, resetLists, useLists } from "../lists";

const fallback = (): string[] => ["x", "b", "y"];

describe("paging through a register", () => {
  test("follows the order the register last showed", () => {
    expect(neighboursOf("b", ["a", "b", "c"], fallback)).toEqual({
      next: "c",
      previous: "a",
    });
    expect(neighboursOf("a", ["a", "b", "c"], fallback)).toEqual({
      next: "b",
      previous: null,
    });
  });

  test("falls back to the default order for a record opened elsewhere", () => {
    expect(neighboursOf("b", ["a", "c"], fallback)).toEqual({
      next: "y",
      previous: "x",
    });
    expect(neighboursOf("b", undefined, fallback)).toEqual({
      next: "y",
      previous: "x",
    });
    expect(neighboursOf("gone", ["a"], fallback)).toEqual({
      next: null,
      previous: null,
    });
  });

  test("remembers per section and forgets on reset", () => {
    rememberOrder("sources", ["s1", "s2"]);
    const first = useLists.getState().order.sources;
    rememberOrder("sources", ["s1", "s2"]);
    expect(useLists.getState().order.sources).toBe(first);
    expect(useLists.getState().order.places).toBeUndefined();
    resetLists();
    expect(useLists.getState().order).toEqual({});
  });
});
