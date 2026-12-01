import { beforeEach, describe, expect, test } from "bun:test";

import { branchKey } from "../../model/types";
import {
  DEFAULT_SETTINGS,
  nodeIdOf,
  selectInGraph,
  GENERATION_LIMITS,
  parseSettings,
  resetExpansion,
  setBranch,
  stepGenerations,
  useGraphView,
} from "../state";

describe("parseSettings", () => {
  test("falls back to the defaults (3 up, 2 down)", () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ down: 2, up: 3 });
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("not json")).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("[1]")).toEqual(DEFAULT_SETTINGS);
  });

  test("keeps valid values and clamps the rest", () => {
    expect(
      parseSettings(
        JSON.stringify({ down: 99, includeSiblings: true, up: 5, x: 1 })
      )
    ).toEqual({
      down: GENERATION_LIMITS.max,
      includePartners: false,
      includeSiblings: true,
      up: 5,
    });
    expect(parseSettings('{"up":"4","down":-3}')).toEqual({
      ...DEFAULT_SETTINGS,
      down: GENERATION_LIMITS.min,
    });
  });
});

describe("graph view state", () => {
  beforeEach(() => {
    useGraphView.setState({ ...DEFAULT_SETTINGS });
    resetExpansion();
  });

  test("steps generations within the limits", () => {
    stepGenerations("up", 1);
    stepGenerations("down", -5);
    expect(useGraphView.getState().up).toBe(4);
    expect(useGraphView.getState().down).toBe(GENERATION_LIMITS.min);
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

  test("names the node of a selection", () => {
    expect(nodeIdOf(null)).toBeNull();
    selectInGraph({ kind: "person", personId: "anna" });
    expect(nodeIdOf(useGraphView.getState().selection)).toBe("p:anna");
    selectInGraph({ familyId: "f", kind: "union" });
    expect(nodeIdOf(useGraphView.getState().selection)).toBe("u:f");
    selectInGraph(null);
  });
});
