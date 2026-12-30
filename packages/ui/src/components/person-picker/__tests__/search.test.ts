import { describe, expect, test } from "bun:test";

import { createDemoTree, displayName, openTreeStore } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { withPick } from "../recent";
import { buildPickerIndex, preferredEntry, searchPersons } from "../search";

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

describe("withPick", () => {
  test("moves a person to the front without duplicates", () => {
    expect(withPick(["a", "b", "c"], "b")).toEqual(["b", "a", "c"]);
  });
});

describe("preferredEntry", () => {
  test("a whole name typed picks that person, in either order", async () => {
    const { index, snapshot } = await load();
    const forward = searchPersons(index, "Sabine Wolf", { limit: 50 });
    const preferred = preferredEntry(forward.hits, "+");
    expect(preferred && displayName(snapshot, preferred)).toBe("Sabine Wolf");
    const sorted = searchPersons(index, "Wolf, Sabine", { limit: 50 });
    expect(preferredEntry(sorted.hits, "+")).toBe(preferred);
  });

  test("a name that only begins someone else's offers a new person", async () => {
    const { index, snapshot } = await load();
    // Johann Gottlieb Lindner matches, but is not "Johann Lindner".
    const { hits } = searchPersons(index, "Johann Lindner", { limit: 50 });
    expect(hits.map((hit) => displayName(snapshot, hit.id))).toContain(
      "Johann Gottlieb Lindner"
    );
    expect(preferredEntry(hits, "+")).toBe("+");
  });

  test("without a way to create, the best match is taken", async () => {
    const { index } = await load();
    const { hits } = searchPersons(index, "Johann Lindner", { limit: 50 });
    expect(preferredEntry(hits)).toBe(hits[0]?.id ?? null);
    expect(preferredEntry([], "+")).toBe("+");
    expect(preferredEntry([])).toBeNull();
  });

  test("two persons of the same whole name leave the choice open", () => {
    const hits = [
      { exact: true, id: "a", match: "name" as const },
      { exact: true, id: "b", match: "name" as const },
    ];
    expect(preferredEntry(hits, "+")).toBeNull();
  });

  test("a name typed with geb. finds her by both surnames", () => {
    const index = [
      {
        id: "anna",
        phoneticKeys: [],
        wholeNames: ["anna lang", "anna wolf"],
        words: ["anna", "lang", "wolf"],
      },
    ];
    for (const typed of ["Anna Wolf geb. Lang", "Anna Wolf (geb. Lang)"]) {
      const { hits } = searchPersons(index, typed, { limit: 10 });
      expect(hits).toEqual([{ exact: true, id: "anna", match: "name" }]);
      expect(preferredEntry(hits, "+")).toBe("anna");
    }
  });

  test("a surname with a particle names her exactly", () => {
    const index = [
      {
        id: "anna",
        phoneticKeys: [],
        wholeNames: ["anna berg von"],
        words: ["anna", "von", "berg"],
      },
    ];
    for (const typed of [
      "Anna von Berg",
      "von Berg, Anna",
      "Anna von Berg geb. van der Meer",
    ]) {
      const { hits } = searchPersons(index, typed, { limit: 10 });
      expect(hits).toEqual([{ exact: true, id: "anna", match: "name" }]);
    }
  });

  test("one of the two names is enough to find her", () => {
    const index = [
      {
        id: "anna",
        phoneticKeys: [],
        wholeNames: ["anna wolf"],
        words: ["anna", "wolf"],
      },
    ];
    const { hits } = searchPersons(index, "Anna Wolf geb. Lang", {
      limit: 10,
    });
    expect(preferredEntry(hits, "+")).toBe("anna");
  });

  test("the person of the whole name leads even a long list", () => {
    const others = Array.from({ length: 5 }, (_, at) => ({
      id: `other${at}`,
      phoneticKeys: [],
      wholeNames: ["anna maria wolf"],
      words: ["anna", "maria", "wolf"],
    }));
    const anna = {
      id: "anna",
      phoneticKeys: [],
      wholeNames: ["anna wolf"],
      words: ["anna", "wolf"],
    };
    const { hits } = searchPersons([...others, anna], "Anna Wolf", {
      limit: 2,
    });
    expect(preferredEntry(hits, "+")).toBe("anna");
  });
});
