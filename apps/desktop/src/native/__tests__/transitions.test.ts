import { describe, expect, it } from "bun:test";

import {
  disableViewTransitions,
  supportsViewTransitions,
} from "../transitions";

describe("view transitions in the desktop shell", () => {
  it("keeps them only where the webview is Chromium", () => {
    expect(supportsViewTransitions("windows")).toBe(true);
    expect(supportsViewTransitions("macos")).toBe(false);
    expect(supportsViewTransitions("linux")).toBe(false);
  });

  it("removes the API so a page change commits at once", () => {
    const prototype = { startViewTransition: () => null };
    disableViewTransitions(prototype);
    expect("startViewTransition" in prototype).toBe(false);
  });
});
