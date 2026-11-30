import { describe, expect, test } from "bun:test";

import {
  DRAG_REGION,
  externalUrl,
  isWindowDragTarget,
  NO_DRAG,
  wantsTextContextMenu,
} from "../drag";
import type { ClosestTarget } from "../drag";

/** A fake element that "matches" the given selectors through `closest`. */
const element = (...matching: string[]): ClosestTarget => {
  const self: ClosestTarget = {
    closest: (selector) => (matching.includes(selector) ? self : null),
  };
  return self;
};

const ORIGIN = "tauri://localhost";

describe("isWindowDragTarget", () => {
  test("empty space inside a marked region moves the window", () => {
    expect(isWindowDragTarget(element(DRAG_REGION))).toBe(true);
  });

  test("controls inside a region keep their own behaviour", () => {
    expect(isWindowDragTarget(element(DRAG_REGION, NO_DRAG))).toBe(false);
  });

  test("anything outside a region is left alone", () => {
    expect(isWindowDragTarget(element())).toBe(false);
    expect(isWindowDragTarget(null)).toBe(false);
  });
});

describe("wantsTextContextMenu", () => {
  const editable = "input, textarea, [contenteditable='true']";

  test("text fields and selections get the native menu", () => {
    expect(wantsTextContextMenu(element(editable), "")).toBe(true);
    expect(wantsTextContextMenu(element(), "Lindner")).toBe(true);
  });

  test("plain UI does not", () => {
    expect(wantsTextContextMenu(element(), "  ")).toBe(false);
    expect(wantsTextContextMenu(null, "")).toBe(false);
  });
});

describe("externalUrl", () => {
  test("web and mail links leave the app", () => {
    expect(externalUrl("https://gov.genealogy.net/item/show/X", ORIGIN)).toBe(
      "https://gov.genealogy.net/item/show/X"
    );
    expect(externalUrl("mailto:archiv@example.org", ORIGIN)).toBe(
      "mailto:archiv@example.org"
    );
  });

  test("in-app routes and odd values stay inside", () => {
    expect(externalUrl("#/persons", ORIGIN)).toBeNull();
    expect(externalUrl("/assets/x.png", ORIGIN)).toBeNull();
    expect(externalUrl("blob:tauri://localhost/123", ORIGIN)).toBeNull();
    expect(externalUrl("file:///etc/hosts", ORIGIN)).toBeNull();
    expect(externalUrl(null, ORIGIN)).toBeNull();
    expect(externalUrl("", ORIGIN)).toBeNull();
  });
});
