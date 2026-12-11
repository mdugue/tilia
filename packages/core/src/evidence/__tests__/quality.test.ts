import { describe, expect, test } from "bun:test";

import { quayOf } from "../quality";

const of = (
  sourceKind: "original" | "derivative" | "authored" | null,
  informant: "primary" | "secondary" | "unknown" | null
) => quayOf({ informant, quality: 0, sourceKind });

describe("quayOf", () => {
  test("keeps the QUAY of a file while no question is answered", () => {
    expect(quayOf({ informant: null, quality: 2, sourceKind: null })).toBe(2);
    expect(
      quayOf({ informant: null, quality: null, sourceKind: null })
    ).toBeNull();
  });

  test("works QUAY out from the answers once there are some", () => {
    expect(of("original", "primary")).toBe(3);
    expect(of("derivative", "primary")).toBe(2);
    expect(of("original", null)).toBe(2);
    expect(of(null, "primary")).toBe(2);
    expect(of("original", "secondary")).toBe(1);
    expect(of("original", "unknown")).toBe(1);
    expect(of("authored", "primary")).toBe(1);
  });
});
