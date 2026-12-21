import { describe, expect, test } from "bun:test";

import { hasPlus, PLUS_FEATURES, PLUS_FREE_IN_BETA } from "../plus";

describe("Urahn Plus", () => {
  test("every Plus feature is free while Urahn is in beta", () => {
    expect(PLUS_FREE_IN_BETA).toBe(true);
    for (const feature of PLUS_FEATURES) {
      expect(hasPlus(feature)).toBe(true);
    }
  });
});
