import { expect, test } from "bun:test";

import type { Years } from "../../lib/event-year";
import { bandAxis } from "../year-band";

const node = (years: Years) => ({ years });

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
