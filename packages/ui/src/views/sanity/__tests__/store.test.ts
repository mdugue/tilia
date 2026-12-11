import { describe, expect, test } from "bun:test";

import { DEFAULT_THRESHOLDS } from "../logic";
import { parseSanityState } from "../store";

describe("parseSanityState", () => {
  test("reads its state field by field", () => {
    const raw = JSON.stringify({
      groupMode: "person",
      ignored: { project: ["a", 1, "b"] },
      includeDuplicates: false,
      includeMissingSources: true,
      thresholds: { ...DEFAULT_THRESHOLDS, maxAge: 999 },
    });
    expect(parseSanityState(raw)).toEqual({
      groupMode: "person",
      ignored: { project: ["a", "b"] },
      includeDuplicates: false,
      includeMissingSources: true,
      thresholds: { ...DEFAULT_THRESHOLDS, maxAge: 130 },
    });
  });

  test("reads its own plain state and survives anything else", () => {
    expect(
      parseSanityState(JSON.stringify({ groupMode: "person" })).groupMode
    ).toBe("person");
    expect(parseSanityState("{oops")).toEqual(parseSanityState(null));
    expect(parseSanityState(null).groupMode).toBe("severity");
  });
});
