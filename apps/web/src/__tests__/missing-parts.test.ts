import { describe, expect, test } from "bun:test";

import { reloadsForMissingPart } from "../missing-parts";

describe("reloadsForMissingPart", () => {
  test("reloads when the tab has not reloaded for an update yet", () => {
    expect(reloadsForMissingPart(null, "urahn@0.5.0+abc")).toBe(true);
  });

  test("reloads again once a newer version runs", () => {
    expect(reloadsForMissingPart("urahn@0.4.1+def", "urahn@0.5.0+abc")).toBe(
      true
    );
  });

  test("lets the error through once this version reloaded, so it never loops", () => {
    expect(reloadsForMissingPart("urahn@0.5.0+abc", "urahn@0.5.0+abc")).toBe(
      false
    );
  });
});
