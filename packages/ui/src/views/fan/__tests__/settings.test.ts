import { expect, test } from "bun:test";

import { parseFanSettings } from "../settings";

test("parseFanSettings reads the persist middleware's shape and its own", () => {
  expect(
    parseFanSettings(JSON.stringify({ state: { generations: 6 }, version: 0 }))
  ).toEqual({ generations: 6 });
  expect(parseFanSettings(JSON.stringify({ generations: 4 }))).toEqual({
    generations: 4,
  });
  expect(parseFanSettings("[]")).toEqual({ generations: null });
  expect(parseFanSettings(null)).toEqual({ generations: null });
});
