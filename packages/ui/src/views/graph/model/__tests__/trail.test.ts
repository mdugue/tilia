import { describe, expect, test } from "bun:test";

import { trailBetween } from "../trail";
import type { GraphEdge, GraphModel } from "../types";

const partner = (person: string, union: string): GraphEdge => ({
  id: `${person}>${union}`,
  kind: "partner",
  slot: 1,
  source: person,
  target: union,
});

const child = (union: string, person: string): GraphEdge => ({
  appliesToPersonId: null,
  biological: true,
  id: `${union}>${person}`,
  kind: "child",
  relation: "biological",
  source: union,
  target: person,
});

/** Grandparents, their two children, and a grandchild of the first. */
const model: GraphModel = {
  edges: [
    partner("p:opa", "u:old"),
    partner("p:oma", "u:old"),
    child("u:old", "p:vater"),
    child("u:old", "p:tante"),
    partner("p:vater", "u:young"),
    partner("p:mutter", "u:young"),
    child("u:young", "p:kind"),
    partner("p:fremd", "u:alone"),
  ],
  persons: [],
  unions: [],
};

describe("trailBetween", () => {
  test("follows the line of descent up to an ancestor", () => {
    expect([...trailBetween(model, "p:oma", "p:kind")].toSorted()).toEqual([
      "p:oma>u:old",
      "p:vater>u:young",
      "u:old>p:vater",
      "u:young>p:kind",
    ]);
  });

  test("goes up and down again to a side branch", () => {
    expect([...trailBetween(model, "p:tante", "p:kind")].toSorted()).toEqual([
      "p:vater>u:young",
      "u:old>p:tante",
      "u:old>p:vater",
      "u:young>p:kind",
    ]);
  });

  test("is empty for the person itself and for someone unconnected", () => {
    expect(trailBetween(model, "p:kind", "p:kind").size).toBe(0);
    expect(trailBetween(model, "p:fremd", "p:kind").size).toBe(0);
    expect(trailBetween(model, "p:nobody", "p:kind").size).toBe(0);
  });
});
