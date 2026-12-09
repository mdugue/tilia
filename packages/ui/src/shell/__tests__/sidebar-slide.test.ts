import { describe, expect, test } from "bun:test";

import { slideWidth } from "../sidebar-layout";

describe("slideWidth", () => {
  test("a sidebar that closes keeps the width it had", () => {
    expect(slideWidth("imperative", [0, 100], 1200, 232)).toBe(232);
  });

  test("a sidebar that opens takes the width it will have", () => {
    expect(slideWidth("collapse", [20, 80], 1200, 0)).toBe(240);
  });

  test("a drag or a window that changes size does not slide", () => {
    expect(slideWidth("drag", [20, 80], 1200, 232)).toBeNull();
    expect(slideWidth("resize", [20, 80], 1200, 232)).toBeNull();
    expect(slideWidth("step-key", [20, 80], 1200, 232)).toBeNull();
  });
});
