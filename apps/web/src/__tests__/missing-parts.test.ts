import { describe, expect, test } from "bun:test";

import { RELOAD_GRACE_MS, reloadsForMissingPart } from "../missing-parts";

describe("reloadsForMissingPart", () => {
  const now = 1_000_000;

  test("reloads when the tab has not reloaded for an update yet", () => {
    expect(reloadsForMissingPart(null, now)).toBe(true);
  });

  test("reloads again once the last reload is a while ago", () => {
    expect(reloadsForMissingPart(now - RELOAD_GRACE_MS - 1, now)).toBe(true);
  });

  test("lets the error through right after a reload, so it never loops", () => {
    expect(reloadsForMissingPart(now - 500, now)).toBe(false);
    expect(reloadsForMissingPart(now - RELOAD_GRACE_MS, now)).toBe(false);
  });
});
