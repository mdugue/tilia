import { expect, test } from "bun:test";

import { ariaOf, formatCombo, pressesOf } from "../format";
import type { KeyNames } from "../format";

const GERMAN: KeyNames = {
  backspace: "Rücktaste",
  ctrl: "Strg",
  enter: "Enter",
  home: "Pos1",
  shift: "Umschalt",
  space: "Leertaste",
};

test("a Mac writes modifiers as symbols in its own order", () => {
  expect(formatCombo("mod+shift+e", GERMAN, true)).toBe("⇧⌘E");
  expect(formatCombo("mod+k", GERMAN, true)).toBe("⌘K");
});

test("Windows writes the names of the keyboard's language", () => {
  expect(formatCombo("mod+shift+e", GERMAN, false)).toBe("Strg+Umschalt+E");
  expect(formatCombo("mod+backspace", GERMAN, false)).toBe("Strg+Rücktaste");
});

test("a sequence is two presses", () => {
  expect(
    pressesOf("g>p", { apple: false, characterKeys: true, names: GERMAN })
  ).toEqual(["G", "P"]);
});

test("switched-off single keys leave the held ones", () => {
  const options = { apple: true, characterKeys: false, names: GERMAN };
  expect(pressesOf("e mod+e", options)).toEqual(["⌘E"]);
  expect(pressesOf("g>p", options)).toEqual([]);
  expect(pressesOf("n", options)).toEqual([]);
});

test("assistive technology hears every live key, but no sequence", () => {
  expect(ariaOf("e mod+e", { apple: true, characterKeys: true })).toBe(
    "E Meta+E"
  );
  expect(ariaOf("g>p", { apple: true, characterKeys: true })).toBeUndefined();
});

test("keys that only say together what they do are all shown", () => {
  const options = { apple: true, characterKeys: true, names: GERMAN };
  expect(pressesOf("up down", options)).toEqual(["↑"]);
  expect(pressesOf("up down", { ...options, every: true })).toEqual(["↑", "↓"]);
});
