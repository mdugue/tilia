import { expect, test } from "bun:test";

import capabilities from "../../../src-tauri/capabilities/default.json";

test("a photo may be put in its place once it is written", () => {
  expect(capabilities.permissions).toContain("fs:allow-rename");
});

test("web links may be opened: the command alone allows no address", () => {
  // `open_url` refuses every address that no scope lists. The second
  // permission brings that scope (http, https, mailto, tel).
  expect(capabilities.permissions).toContain("opener:allow-open-url");
  expect(capabilities.permissions).toContain("opener:allow-default-urls");
});
