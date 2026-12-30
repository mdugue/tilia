import { expect, test } from "bun:test";

import { startMap } from "../maplibre";

test("where no map can start there is none, and nothing is thrown", () => {
  // Without a page MapLibre fails as it does without WebGL.
  expect(startMap({ container: "map", style: "" })).toBeNull();
});
