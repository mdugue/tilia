import { describe, expect, test } from "bun:test";

import {
  AFTER_TOUCH_MS,
  isMadeUpHover,
  NO_TOUCH,
  nextHoverState,
} from "../touch-hover";

const event = (
  type: string,
  pointerType: string,
  at: number,
  moved = false
) => ({ at, moved, pointerType, type });

describe("touch hover", () => {
  test("a mouse hovers as long as nothing touched", () => {
    expect(isMadeUpHover(NO_TOUCH, event("pointerenter", "mouse", 10))).toBe(
      false
    );
  });

  test("after a tap, the mouse the browser makes up does not hover", () => {
    const touched = nextHoverState(NO_TOUCH, event("pointerdown", "touch", 0));
    expect(isMadeUpHover(touched, event("pointerenter", "mouse", 20))).toBe(
      true
    );
    expect(isMadeUpHover(touched, event("pointerover", "mouse", 5000))).toBe(
      true
    );
    expect(isMadeUpHover(touched, event("pointerleave", "mouse", 20))).toBe(
      false
    );
  });

  test("a mouse that moves right after the tap is still made up", () => {
    const touched = nextHoverState(NO_TOUCH, event("pointerdown", "touch", 0));
    const after = nextHoverState(
      touched,
      event("pointermove", "mouse", AFTER_TOUCH_MS / 2, true)
    );
    expect(after.touch).toBe(true);
  });

  test("a mouse that moves later by itself hovers again", () => {
    const touched = nextHoverState(NO_TOUCH, event("pointerdown", "touch", 0));
    const still = nextHoverState(
      touched,
      event("pointermove", "mouse", AFTER_TOUCH_MS * 2, false)
    );
    expect(still.touch).toBe(true);
    const moved = nextHoverState(
      touched,
      event("pointermove", "mouse", AFTER_TOUCH_MS * 2, true)
    );
    expect(isMadeUpHover(moved, event("pointerenter", "mouse", 3000))).toBe(
      false
    );
  });
});
