import { describe, expect, test } from "bun:test";

import {
  EMPTY_REGISTER_FILTER,
  parseRegisters,
  resetRegisterFilter,
  serializeRegisters,
  updateRegisterFilter,
  useRegisterFilters,
} from "../store";

const stateOf = (register: string) =>
  useRegisterFilters.getState().registers[register] ?? EMPTY_REGISTER_FILTER;

describe("register filter store", () => {
  test("keeps each register apart and applies updaters on the latest state", () => {
    updateRegisterFilter("a", { query: "lind" });
    updateRegisterFilter("a", (current) => ({
      filters: [
        ...current.filters,
        { field: "sex", kind: "values", op: "is", values: ["F"] },
      ],
    }));
    updateRegisterFilter("a", (current) => ({
      filters: [
        ...current.filters,
        { field: "sourced", kind: "flag", value: false },
      ],
    }));
    expect(stateOf("a").query).toBe("lind");
    expect(stateOf("a").filters).toHaveLength(2);
    expect(stateOf("b")).toEqual(EMPTY_REGISTER_FILTER);
  });

  test("resets search and filters", () => {
    updateRegisterFilter("c", { query: "x" });
    resetRegisterFilter("c");
    expect(stateOf("c")).toEqual({ filters: [], query: "" });
  });
});

describe("persistence", () => {
  test("stores filters, not the search text", () => {
    const raw = serializeRegisters({
      places: {
        filters: [
          { field: "born", from: 1800, kind: "range", op: "after", to: null },
        ],
        query: "secret",
      },
    });
    expect(raw).not.toContain("secret");
    expect(parseRegisters(raw)).toEqual({
      places: {
        filters: [
          { field: "born", from: 1800, kind: "range", op: "after", to: null },
        ],
        query: "",
      },
    });
  });

  test("survives missing, broken and foreign data", () => {
    expect(parseRegisters(null)).toEqual({});
    expect(parseRegisters("{not json")).toEqual({});
    expect(parseRegisters("[1,2]")).toEqual({});
    expect(
      parseRegisters(
        JSON.stringify({
          places: { filters: "x" },
          sources: 3,
        })
      )
    ).toEqual({ places: { filters: [], query: "" } });
  });

  test("drops filters that were left incomplete", () => {
    const raw = JSON.stringify({
      places: {
        filters: [
          { field: "surname", kind: "values", op: "is", values: [] },
          { field: "sex", kind: "values", op: "is", values: ["F"] },
        ],
      },
    });
    expect(parseRegisters(raw).places?.filters).toEqual([
      { field: "sex", kind: "values", op: "is", values: ["F"] },
    ]);
  });

  test("what narrows the family ends with the session", () => {
    const raw = serializeRegisters({
      persons: {
        filters: [{ field: "sex", kind: "values", op: "is", values: ["F"] }],
        query: "",
      },
    });
    expect(parseRegisters(raw)).toEqual({});
  });
});
