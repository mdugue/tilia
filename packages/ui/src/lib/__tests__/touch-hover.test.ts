import { describe, expect, test } from "bun:test";

import { AFTER_TOUCH_MS, isMadeUpHover, nextTouchedAt } from "../touch-hover";

const event = (
  type: string,
  pointerType: string,
  at: number,
  moved = false
) => ({ at, moved, pointerType, type });

const hover = event("pointerenter", "mouse", 0);
const touched = nextTouchedAt(null, event("pointerdown", "touch", 0));
const later = AFTER_TOUCH_MS * 2;

describe("touch hover", () => {
  test("a mouse hovers as long as nothing touched", () => {
    expect(isMadeUpHover(null, hover)).toBe(false);
  });

  test("after a tap, the mouse the browser makes up does not hover", () => {
    expect(isMadeUpHover(touched, hover)).toBe(true);
    expect(isMadeUpHover(touched, event("pointerover", "mouse", later))).toBe(
      true
    );
    expect(isMadeUpHover(touched, event("pointerout", "mouse", 20))).toBe(true);
    expect(isMadeUpHover(touched, event("pointerleave", "mouse", 20))).toBe(
      false
    );
  });

  test("a finger never hovers, but leaves", () => {
    expect(isMadeUpHover(null, event("pointerover", "touch", 0))).toBe(true);
    expect(isMadeUpHover(null, event("pointerout", "touch", 0))).toBe(true);
    expect(isMadeUpHover(null, event("pointerleave", "touch", 0))).toBe(false);
  });

  test("lifting the finger starts the time again", () => {
    const lifted = nextTouchedAt(touched, event("pointerup", "touch", later));
    const soon = event("pointermove", "mouse", later + 10, true);
    expect(isMadeUpHover(nextTouchedAt(lifted, soon), hover)).toBe(true);
  });

  test("a mouse that moves right after the tap is still made up", () => {
    const soon = event("pointermove", "mouse", AFTER_TOUCH_MS / 2, true);
    expect(isMadeUpHover(nextTouchedAt(touched, soon), hover)).toBe(true);
  });

  test("a mouse that moves later by itself hovers again", () => {
    const still = event("pointermove", "mouse", later);
    expect(isMadeUpHover(nextTouchedAt(touched, still), hover)).toBe(true);
    const moved = event("pointermove", "mouse", later, true);
    expect(isMadeUpHover(nextTouchedAt(touched, moved), hover)).toBe(false);
  });
});
