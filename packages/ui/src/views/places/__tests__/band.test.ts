import { expect, test } from "bun:test";

import { bandAxis } from "../place-band";
import type { PlaceNode } from "../tree";

const node = (years: PlaceNode["years"]): PlaceNode => ({
  children: [],
  id: "p",
  located: false,
  name: "p",
  ownEvents: 1,
  persons: 1,
  totalEvents: 1,
  type: "village",
  years,
});

test("the axis runs from round years around every place's events", () => {
  const axis = bandAxis([
    node({ from: 1633, to: 1700 }),
    node({ from: 1850, to: 2025 }),
  ]);
  expect(axis?.from).toBe(1600);
  expect(axis?.to).toBe(2050);
  expect(axis?.ticks).toEqual([1700, 1800, 1900, 2000]);
});

test("a list without dated events has no axis", () => {
  expect(bandAxis([node(null)])).toBeNull();
});
