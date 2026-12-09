import { ariaKeyshortcuts } from "@ui-sdk/core/shortcuts";

import { isCharacterKey, isSequence, partsOf, sequenceOf } from "./catalog";

/** Names of keys that read differently by language ("Strg", "Umschalt"). */
export interface KeyNames {
  ctrl: string;
  shift: string;
  backspace: string;
  enter: string;
  space: string;
  home: string;
}

const APPLE_GLYPHS: Record<string, string> = {
  alt: "⌥",
  backspace: "⌫",
  ctrl: "⌃",
  down: "↓",
  enter: "↩",
  escape: "esc",
  home: "↖",
  left: "←",
  meta: "⌘",
  mod: "⌘",
  right: "→",
  shift: "⇧",
  tab: "⇥",
  up: "↑",
};

/** Modifiers in the order macOS writes them. */
const APPLE_ORDER = ["ctrl", "alt", "shift", "mod", "meta"];

const OTHER_GLYPHS: Record<string, string> = {
  alt: "Alt",
  down: "↓",
  escape: "Esc",
  left: "←",
  right: "→",
  tab: "Tab",
  up: "↑",
};

const nameOf = (part: string, names: KeyNames, apple: boolean): string => {
  if (part === "space") {
    return names.space;
  }
  if (apple) {
    return APPLE_GLYPHS[part] ?? part.toUpperCase();
  }
  if (part === "mod" || part === "ctrl") {
    return names.ctrl;
  }
  if (part === "shift" || part === "backspace" || part === "enter") {
    return names[part];
  }
  if (part === "home") {
    return names.home;
  }
  return OTHER_GLYPHS[part] ?? part.toUpperCase();
};

/**
 * One set of keys as the platform writes it: `⇧⌘E` on a Mac, `Strg+Umschalt+E`
 * on a German Windows keyboard. ui-sdk writes the latter in English only.
 */
export const formatCombo = (
  combo: string,
  names: KeyNames,
  apple: boolean
): string => {
  const parts = partsOf(combo);
  if (!apple) {
    return parts.map((part) => nameOf(part, names, false)).join("+");
  }
  const modifiers = parts
    .filter((part) => APPLE_ORDER.includes(part))
    .toSorted((a, b) => APPLE_ORDER.indexOf(a) - APPLE_ORDER.indexOf(b));
  const rest = parts.filter((part) => !APPLE_ORDER.includes(part));
  return [...modifiers, ...rest]
    .map((part) => nameOf(part, names, true))
    .join("");
};

/**
 * The keys that are live: without the ones of a single character while
 * those are switched off. A sequence is all character keys.
 */
export const liveKeys = (keys: string, characterKeys: boolean): string[] => {
  if (isSequence(keys)) {
    return characterKeys ? [keys] : [];
  }
  return keys
    .split(" ")
    .filter(
      (combo) => combo !== "" && (characterKeys || !isCharacterKey(combo))
    );
};

/**
 * What to show for a command's keys: the first live set, split into the
 * presses of a sequence (`["G", "P"]`), or nothing when none is live.
 * `every` shows all sets side by side, for keys that only together say
 * what they do (the arrows).
 */
export const pressesOf = (
  keys: string,
  options: {
    names: KeyNames;
    apple: boolean;
    characterKeys: boolean;
    every?: boolean;
  }
): string[] => {
  const live = liveKeys(keys, options.characterKeys);
  const [first] = live;
  if (first === undefined) {
    return [];
  }
  const sets = options.every === true ? live : [first];
  const presses = isSequence(first) ? sequenceOf(first) : sets;
  return presses.map((combo) =>
    formatCombo(combo, options.names, options.apple)
  );
};

/**
 * The value of `aria-keyshortcuts`: every live set, so assistive technology
 * hears them all. A sequence has no ARIA form and is left out.
 */
export const ariaOf = (
  keys: string,
  options: { apple: boolean; characterKeys: boolean }
): string | undefined => {
  const live = liveKeys(keys, options.characterKeys).filter(
    (combo) => !isSequence(combo)
  );
  return live.length > 0
    ? ariaKeyshortcuts(live.join(" "), options.apple)
    : undefined;
};
