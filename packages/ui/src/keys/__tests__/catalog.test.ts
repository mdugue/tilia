import { expect, test } from "bun:test";

import shell from "../../i18n/locales/de/shell";
import {
  acceleratorOf,
  COMMAND_IDS,
  isCharacterKey,
  isSequence,
  keysOf,
  PAGE_GROUPS,
  partsOf,
  specOf,
} from "../catalog";
import type { CommandGroup, CommandId } from "../catalog";

/**
 * Groups whose keys can be live at the same moment. A record's page and
 * an edit page never are (Escape means "back to the list" on one and
 * "cancel" on the other). The lenses share the moment with a list, which is
 * one of them; everything shares it with "app" and "go".
 */
const TOGETHER: readonly (readonly CommandGroup[])[] = [
  ["app", "go", "record"],
  ["app", "go", "edit"],
  ["app", "go", "tree", "list"],
];

/**
 * Keys that may stand twice on purpose: N is "new" in a list and "new
 * person" everywhere else (the list's binding is newer and wins), E is
 * the same "edit" on a record and on the tree.
 */
const SHARED = new Set(["n", "e", "mod+e"]);

/** Combinations the browser or the system keeps for itself. */
const RESERVED = [
  "mod+n",
  "mod+t",
  "mod+w",
  "mod+q",
  "mod+l",
  "mod+r",
  "mod+p",
  "mod+d",
  "mod+h",
  "mod+m",
  "f5",
];

const combosOf = (id: CommandId): string[] =>
  [keysOf(id, false), keysOf(id, true)].flatMap((keys) => keys.split(" "));

test("no key stands for two things at the same moment", () => {
  for (const groups of TOGETHER) {
    const owner = new Map<string, CommandId>();
    for (const id of COMMAND_IDS) {
      if (!groups.includes(specOf(id).group) || specOf(id).hintOnly) {
        continue;
      }
      for (const combo of new Set(combosOf(id))) {
        const other = owner.get(combo);
        if (other !== undefined && other !== id && !SHARED.has(combo)) {
          throw new Error(`${combo}: ${other} and ${id}`);
        }
        owner.set(combo, id);
      }
    }
  }
});

test("the web app leaves the browser's own keys alone", () => {
  for (const id of COMMAND_IDS) {
    if (specOf(id).group === "desktop") {
      continue;
    }
    for (const combo of combosOf(id)) {
      expect(RESERVED).not.toContain(combo);
    }
  }
});

test("no key needs Ctrl+Alt (AltGr) or Option/Alt with a letter", () => {
  for (const id of COMMAND_IDS) {
    for (const combo of combosOf(id)) {
      const parts = partsOf(combo);
      const letter = parts.some((part) => /^[a-z]$/u.test(part));
      expect(parts.includes("alt") && letter).toBe(false);
      expect(parts.includes("ctrl") && parts.includes("alt")).toBe(false);
    }
  }
});

test("single keys and sequences belong to pages, never to a field", () => {
  for (const id of COMMAND_IDS) {
    const keys = keysOf(id, false);
    const single = keys.split(" ").some(isCharacterKey) || isSequence(keys);
    if (single) {
      expect(specOf(id).allowInInput ?? false).toBe(false);
    }
  }
  expect(PAGE_GROUPS.has("app")).toBe(false);
});

test("every command has a name", () => {
  const names = shell.commands as Record<string, Record<string, string>>;
  for (const id of COMMAND_IDS) {
    const [group = "", name = ""] = id.split(".");
    expect(names[group]?.[name]).toBeString();
  }
});

test("menu accelerators come from the held keys only", () => {
  expect(acceleratorOf("app.export", true)).toBe("CmdOrCtrl+Shift+E");
  expect(acceleratorOf("record.edit", false)).toBe("CmdOrCtrl+E");
  expect(acceleratorOf("app.redo", false)).toBe("Ctrl+Y");
  expect(acceleratorOf("app.redo", true)).toBe("CmdOrCtrl+Shift+Z");
  expect(acceleratorOf("record.back", false)).toBeUndefined();
  expect(acceleratorOf("tree.graph", false)).toBeUndefined();
});
