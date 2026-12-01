import { describe, expect, test } from "bun:test";

import { branchKey } from "../../model/types";
import { DEFAULT_SETTINGS, parseSettings, withBranch } from "../state";

describe("parseSettings", () => {
  test("falls back to the defaults", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("not json")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("[1]")).toEqual(DEFAULT_SETTINGS);
  });

  test("keeps the switches and drops what it does not know", () => {
    expect(
      parseSettings(JSON.stringify({ includeSiblings: true, up: 5, x: 1 }))
    ).toEqual({ includePartners: false, includeSiblings: true });
  });
});

describe("withBranch", () => {
  test("adds a branch once and takes it out again", () => {
    const key = branchKey("up", "anna");
    expect(withBranch([], key, true)).toEqual([key]);
    expect(withBranch([key], key, true)).toEqual([key]);
    expect(withBranch(["down:otto", key], key, false)).toEqual(["down:otto"]);
    expect(withBranch([], key, false)).toEqual([]);
  });
});
