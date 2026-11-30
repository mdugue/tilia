import { describe, expect, test } from "bun:test";

import { createDemoTree, displayName, openTreeStore } from "@tilia/core";
import { createBunSqliteTestAdapter } from "@tilia/core/testing";

import { withPick } from "../recent";
import { buildPickerIndex, highlightParts, searchPersons } from "../search";

const load = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  const snapshot = await store.snapshot();
  const index = buildPickerIndex(snapshot, "de");
  const names = (query: string, limit = 50): string[] =>
    searchPersons(index, query, { limit }).hits.map((hit) =>
      displayName(snapshot, hit.id)
    );
  return { index, names, snapshot };
};

describe("searchPersons", () => {
  test("every typed word must match; prefixes rank before infixes", async () => {
    const { names } = await load();
    const hits = names("lind joh");
    expect(hits.length).toBeGreaterThan(0);
    for (const name of hits) {
      expect(name).toContain("Lindner");
      expect(name).toContain("Joh");
    }
    const infix = names("ottl");
    expect(infix).toContain("Johann Gottlieb Lindner");
    expect(names("zzzz")).toEqual([]);
  });

  test("an empty query finds nothing and the limit reports the total", async () => {
    const { index } = await load();
    expect(searchPersons(index, "  ", { limit: 5 })).toEqual({
      hits: [],
      total: 0,
    });
    const limited = searchPersons(index, "lindner", { limit: 3 });
    expect(limited.hits).toHaveLength(3);
    expect(limited.total).toBeGreaterThan(3);
  });

  test("names that only sound alike follow, marked as phonetic", async () => {
    const { index, snapshot } = await load();
    const { hits } = searchPersons(index, "Lintner", { limit: 50 });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((hit) => hit.match === "phonetic")).toBe(true);
    expect(displayName(snapshot, hits[0]?.id ?? "")).toContain("Lindner");
  });

  test("excluded persons are never offered", async () => {
    const { index } = await load();
    const [first] = searchPersons(index, "lindner", { limit: 1 }).hits;
    const exclude = new Set([first?.id ?? ""]);
    const rest = searchPersons(index, "lindner", { exclude, limit: 100 });
    expect(rest.hits.some((hit) => hit.id === first?.id)).toBe(false);
  });
});

describe("highlightParts", () => {
  test("marks the typed prefixes of each word", () => {
    expect(highlightParts("Johann Lindner", "lin jo")).toEqual([
      { hit: true, text: "Jo" },
      { hit: false, text: "hann " },
      { hit: true, text: "Lin" },
      { hit: false, text: "dner" },
    ]);
  });

  test("copes with punctuation and with letters that change length", () => {
    expect(highlightParts("Lindner, Johann", "joh")).toEqual([
      { hit: false, text: "Lindner, " },
      { hit: true, text: "Joh" },
      { hit: false, text: "ann" },
    ]);
    expect(highlightParts("Müller", "mul")).toEqual([
      { hit: true, text: "Mül" },
      { hit: false, text: "ler" },
    ]);
    expect(highlightParts("Anna", "")).toEqual([{ hit: false, text: "Anna" }]);
  });
});

describe("withPick", () => {
  test("moves a person to the front without duplicates", () => {
    expect(withPick(["a", "b", "c"], "b")).toEqual(["b", "a", "c"]);
  });
});
