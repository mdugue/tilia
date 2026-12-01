import { beforeEach, describe, expect, test } from "bun:test";

import { branchKey } from "../../model/types";
import {
  DEFAULT_SETTINGS,
  parseSettings,
  resetExpansion,
  setBranch,
  useGraphView,
} from "../state";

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

describe("graph view state", () => {
  beforeEach(() => {
    useGraphView.setState({ ...DEFAULT_SETTINGS });
    resetExpansion();
  });

  test("opens and closes branches as two exclusive sets", () => {
    const key = branchKey("up", "anna");
    setBranch("up", "anna", true);
    expect(useGraphView.getState().expanded.has(key)).toBe(true);
    expect(useGraphView.getState().anchorNodeId).toBe("p:anna");
    setBranch("up", "anna", false);
    expect(useGraphView.getState().expanded.has(key)).toBe(false);
    expect(useGraphView.getState().collapsed.has(key)).toBe(true);
    setBranch("up", "anna", true);
    expect(useGraphView.getState().collapsed.has(key)).toBe(false);
    resetExpansion();
    expect(useGraphView.getState().expanded.size).toBe(0);
    expect(useGraphView.getState().collapsed.size).toBe(0);
  });
});
