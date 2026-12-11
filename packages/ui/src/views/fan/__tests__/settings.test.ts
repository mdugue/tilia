import { expect, test } from "bun:test";

import { parseFanSettings } from "../settings";

test("parseFanSettings reads its own state and survives anything else", () => {
  expect(parseFanSettings(JSON.stringify({ generations: 4 }))).toEqual({
    generations: 4,
  });
  expect(parseFanSettings("[]")).toEqual({ generations: null });
  expect(parseFanSettings("{oops")).toEqual({ generations: null });
  expect(parseFanSettings(null)).toEqual({ generations: null });
});
