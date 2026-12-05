import { expect, test } from "bun:test";

import { stackFrames } from "../protocol";

const at = "    at open (https://app.urahn.app/assets/sqlite.worker-1.js:4:2)";

test("a V8 stack loses its message, even one that looks like a frame", () => {
  const error = new Error(`Sabine Wolf\n${at}`);
  error.stack = `Error: Sabine Wolf\n${at}\n${at}`;
  expect(stackFrames(error)).toEqual([at]);
});

test("keeps the frames of Gecko and WebKit, which start without a message", () => {
  const error = new Error("Sabine Wolf");
  error.stack = "open@https://app.urahn.app/assets/sqlite.worker-1.js:4:2\n";
  expect(stackFrames(error)).toEqual([
    "open@https://app.urahn.app/assets/sqlite.worker-1.js:4:2",
  ]);
});

test("drops every line that is not a frame", () => {
  const error = new Error("x");
  error.stack = "Something else: Sabine Wolf\nWolf, Sabine\n";
  expect(stackFrames(error)).toEqual([]);
});
