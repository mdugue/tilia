import { describe, expect, test } from "bun:test";

import {
  addNote,
  createDemoTree,
  deletePlace,
  openTreeStore,
  places,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { RANK, searchEntries } from "../../../lib/search";
import { eventPersonIds } from "../../sources/record-ref";
import { buildPlaceSearchIndex } from "../search";
import {
  buildPlaceTree,
  eventsAtPlace,
  parseCoordinate,
  placeAncestors,
  placeWithDescendants,
  searchPlaceTree,
} from "../tree";
import type { PlaceNode } from "../tree";

/** The tree as the register shows it for a search text. */
const searchTree = (
  snapshot: TreeSnapshot,
  roots: readonly PlaceNode[],
  query: string
) =>
  searchPlaceTree(roots, searchEntries(buildPlaceSearchIndex(snapshot), query));

const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  return { snapshot: await store.snapshot(), store };
};

const idOf = (snapshot: TreeSnapshot, name: string): string => {
  for (const place of snapshot.places.values()) {
    if (place.name === name) {
      return place.id;
    }
  }
  throw new Error(`No place named ${name}`);
};

const names = (nodes: readonly { name: string }[]): string[] =>
  nodes.map((node) => node.name);

describe("buildPlaceTree", () => {
  test("nests places under their parents, sorted by name", async () => {
    const { snapshot } = await loadDemo();
    const tree = buildPlaceTree(snapshot);
    expect(names(tree.roots)).toEqual([
      "Deutschland",
      "Frankreich",
      "Vereinigte Staaten",
    ]);
    expect(tree.byId.size).toBe(snapshot.places.size);
    const germany = tree.byId.get(idOf(snapshot, "Deutschland"));
    expect(names(germany?.children ?? [])).toEqual([
      "Hamburg",
      "Sachsen",
      "Schlesien",
    ]);
    const village = tree.byId.get(idOf(snapshot, "Lindenthal"));
    expect(names(village?.children ?? [])).toEqual(["Kirche St. Nikolai"]);
    expect(village?.type).toBe("village");
  });

  test("counts each person at a place once, with the places below", async () => {
    const { snapshot } = await loadDemo();
    const tree = buildPlaceTree(snapshot);
    const village = tree.byId.get(idOf(snapshot, "Lindenthal"));
    const church = tree.byId.get(idOf(snapshot, "Kirche St. Nikolai"));
    const saxony = tree.byId.get(idOf(snapshot, "Sachsen"));
    // Someone baptised in the church and buried in the village counts once.
    expect(village?.persons).toBeGreaterThanOrEqual(church?.persons ?? 0);
    expect(village?.persons).toBeLessThan(
      (church?.persons ?? 0) + (village?.persons ?? 0) + 1
    );
    expect(saxony?.ownEvents).toBe(0);
    expect(saxony?.persons).toBeGreaterThanOrEqual(village?.persons ?? 0);
    const people = new Set<string>();
    for (const id of placeWithDescendants(snapshot, saxony?.id ?? "")) {
      for (const event of snapshot.eventsByPlace.get(id) ?? []) {
        for (const personId of eventPersonIds(snapshot, event)) {
          people.add(personId);
        }
      }
    }
    expect(saxony?.persons).toBe(people.size);
  });

  test("spans the years of the events at a place and below it", async () => {
    const { snapshot } = await loadDemo();
    const tree = buildPlaceTree(snapshot);
    const village = tree.byId.get(idOf(snapshot, "Lindenthal"));
    const church = tree.byId.get(idOf(snapshot, "Kirche St. Nikolai"));
    expect(village?.years).not.toBeNull();
    expect(village?.years?.from).toBeLessThanOrEqual(church?.years?.from ?? 0);
    expect(village?.years?.to).toBeGreaterThanOrEqual(church?.years?.to ?? 0);
    const germany = tree.byId.get(idOf(snapshot, "Deutschland"));
    expect(germany?.years?.from).toBeLessThanOrEqual(village?.years?.from ?? 0);
  });

  test("rolls event counts up to every ancestor", async () => {
    const { snapshot } = await loadDemo();
    const tree = buildPlaceTree(snapshot);
    for (const node of tree.byId.values()) {
      let expected = 0;
      for (const id of placeWithDescendants(snapshot, node.id)) {
        expected += snapshot.eventsByPlace.get(id)?.length ?? 0;
      }
      expect(node.totalEvents).toBe(expected);
      expect(node.ownEvents).toBe(
        snapshot.eventsByPlace.get(node.id)?.length ?? 0
      );
    }
    const village = tree.byId.get(idOf(snapshot, "Lindenthal"));
    const church = tree.byId.get(idOf(snapshot, "Kirche St. Nikolai"));
    expect(church?.totalEvents).toBeGreaterThan(0);
    expect(village?.totalEvents).toBe(
      (village?.ownEvents ?? 0) + (church?.totalEvents ?? 0)
    );
    const total = tree.roots.reduce((sum, root) => sum + root.totalEvents, 0);
    let placed = 0;
    for (const events of snapshot.eventsByPlace.values()) {
      placed += events.length;
    }
    expect(total).toBe(placed);
  });

  test("survives a parent cycle and still shows every place", async () => {
    const { snapshot, store } = await loadDemo();
    const germany = idOf(snapshot, "Deutschland");
    const church = idOf(snapshot, "Kirche St. Nikolai");
    await store.write((tx) => {
      tx.update(places, germany, { parentId: church });
    });
    const looped = await store.snapshot();
    const tree = buildPlaceTree(looped);
    expect(tree.byId.size).toBe(looped.places.size);
    expect(placeWithDescendants(looped, germany).has(church)).toBe(true);
    expect(placeAncestors(looped, church)).toHaveLength(4);
  });

  test("moves children up when a place is deleted", async () => {
    const { snapshot, store } = await loadDemo();
    const county = idOf(snapshot, "Amt Lindenthal");
    const saxony = idOf(snapshot, "Sachsen");
    await store.write((tx) => {
      deletePlace(tx, county, saxony);
    });
    const after = await store.snapshot();
    const tree = buildPlaceTree(after);
    expect(tree.byId.has(county)).toBe(false);
    expect(names(tree.byId.get(saxony)?.children ?? [])).toEqual([
      "Dresden",
      "Görlitz",
      "Leipzig",
      "Lindenthal",
    ]);
  });
});

describe("descendants and ancestors", () => {
  test("collects the whole subtree, including the place itself", async () => {
    const { snapshot } = await loadDemo();
    const village = idOf(snapshot, "Lindenthal");
    const subtree = placeWithDescendants(snapshot, village);
    expect(subtree).toEqual(
      new Set([village, idOf(snapshot, "Kirche St. Nikolai")])
    );
    const all = placeWithDescendants(snapshot, idOf(snapshot, "Deutschland"));
    expect(all.has(village)).toBe(true);
    expect(all.has(idOf(snapshot, "New York"))).toBe(false);
  });

  test("lists ancestors nearest first", async () => {
    const { snapshot } = await loadDemo();
    expect(
      placeAncestors(snapshot, idOf(snapshot, "Kirche St. Nikolai")).map(
        (id) => snapshot.places.get(id)?.name
      )
    ).toEqual(["Lindenthal", "Amt Lindenthal", "Sachsen", "Deutschland"]);
    expect(placeAncestors(snapshot, idOf(snapshot, "Deutschland"))).toEqual([]);
  });
});

describe("searchPlaceTree", () => {
  test("returns everything for an empty query", async () => {
    const { snapshot } = await loadDemo();
    const { roots } = buildPlaceTree(snapshot);
    const result = searchTree(snapshot, roots, "  ");
    expect(result.roots).toEqual(roots);
    expect(result.expanded).toEqual([]);
  });

  test("finds historical names and opens the path to them", async () => {
    const { snapshot } = await loadDemo();
    const { roots } = buildPlaceTree(snapshot);
    const result = searchTree(snapshot, roots, "Lyndental");
    expect(result.matchCount).toBe(1);
    expect(names(result.roots)).toEqual(["Deutschland"]);
    expect(new Set(result.expanded)).toEqual(
      new Set([
        idOf(snapshot, "Deutschland"),
        idOf(snapshot, "Sachsen"),
        idOf(snapshot, "Amt Lindenthal"),
      ])
    );
    const saxony = result.roots[0]?.children[0];
    expect(names(saxony?.children ?? [])).toEqual(["Amt Lindenthal"]);
    // The match keeps its subtree, but only the path to it is opened.
    const village = saxony?.children[0]?.children[0];
    expect(village?.name).toBe("Lindenthal");
    expect(names(village?.children ?? [])).toEqual(["Kirche St. Nikolai"]);
    expect(result.expanded).not.toContain(village?.id ?? "");
  });

  test("ignores diacritics and keeps counts of the original nodes", async () => {
    const { snapshot } = await loadDemo();
    const { roots, byId } = buildPlaceTree(snapshot);
    const result = searchTree(snapshot, roots, "nieuw amsterdam");
    expect(names(result.roots)).toEqual(["Vereinigte Staaten"]);
    expect(result.roots[0]?.totalEvents).toBe(
      byId.get(idOf(snapshot, "Vereinigte Staaten"))?.totalEvents ?? -1
    );
    expect(searchTree(snapshot, roots, "atlantis").roots).toEqual([]);
    // Several matches in one branch: "Lindenthal" and "Amt Lindenthal".
    const nested = searchTree(snapshot, roots, "lindenthal");
    expect(nested.matchCount).toBe(2);
    expect(nested.expanded).toContain(idOf(snapshot, "Amt Lindenthal"));
  });
});

describe("buildPlaceSearchIndex", () => {
  test("says which name or note a place was found by", async () => {
    const { snapshot, store } = await loadDemo();
    const village = idOf(snapshot, "Lindenthal");
    await store.write((tx) => {
      addNote(
        tx,
        { id: village, kind: "place" },
        "1813 von durchziehenden Truppen geplündert."
      );
    });
    const index = buildPlaceSearchIndex(await store.snapshot());

    // The row shows "Lindenthal": the older name stands under it.
    const byName = searchEntries(index, "lyndental")?.finds.get(village);
    expect(byName?.rank).toBe(RANK.nameStart);
    expect(byName?.text).toMatchObject({ origin: "name", text: "Lyndental" });

    const shown = searchEntries(index, "lindenthal")?.finds.get(village);
    expect(shown?.text).toBeNull();

    const byNote = searchEntries(index, "truppen")?.finds;
    expect([...(byNote?.keys() ?? [])]).toEqual([village]);
    expect(byNote?.get(village)?.rank).toBe(RANK.remarkWhole);
    expect(byNote?.get(village)?.text?.origin).toBe("note");
  });
});

describe("eventsAtPlace", () => {
  test("lists own and sub-place events in chronological order", async () => {
    const { snapshot } = await loadDemo();
    const village = idOf(snapshot, "Lindenthal");
    const church = idOf(snapshot, "Kirche St. Nikolai");
    const entries = eventsAtPlace(snapshot, village);
    expect(entries).toHaveLength(
      (snapshot.eventsByPlace.get(village)?.length ?? 0) +
        (snapshot.eventsByPlace.get(church)?.length ?? 0)
    );
    expect(entries.some((entry) => entry.atSubPlace)).toBe(true);
    for (const entry of entries) {
      expect(entry.atSubPlace).toBe(entry.event.placeId === church);
    }
    const keys = entries.map(
      (entry) => entry.event.dateSortMin ?? Number.MAX_SAFE_INTEGER
    );
    expect(keys).toEqual(keys.toSorted((a, b) => a - b));
  });
});

describe("coordinates and links", () => {
  test("parses decimal coordinates with comma or point", () => {
    expect(parseCoordinate("51,03", "lat")).toEqual({ ok: true, value: 51.03 });
    expect(parseCoordinate(" -98.6 ", "lng")).toEqual({
      ok: true,
      value: -98.6,
    });
    expect(parseCoordinate("", "lat")).toEqual({ ok: true, value: null });
    expect(parseCoordinate("90", "lat")).toEqual({ ok: true, value: 90 });
  });

  test("rejects text and out-of-range values", () => {
    expect(parseCoordinate("90.1", "lat").ok).toBe(false);
    expect(parseCoordinate("-181", "lng").ok).toBe(false);
    expect(parseCoordinate("180", "lng").ok).toBe(true);
    expect(parseCoordinate("51°", "lat").ok).toBe(false);
    expect(parseCoordinate("1e3", "lng").ok).toBe(false);
    expect(parseCoordinate("5.", "lat").ok).toBe(false);
  });
});

describe("searchPlaceTree under a filter", () => {
  test("keeps what passes with its ancestors, and only that below a match", async () => {
    const { snapshot } = await loadDemo();
    const tree = buildPlaceTree(snapshot);
    const village = idOf(snapshot, "Lindenthal");
    const saxony = idOf(snapshot, "Sachsen");
    const found = searchPlaceTree(tree.roots, null, new Set([village, saxony]));
    expect(found.matchCount).toBe(2);
    expect(names(found.roots)).toEqual(["Deutschland"]);
    const kept = found.roots[0]?.children ?? [];
    expect(names(kept)).toEqual(["Sachsen"]);
    const below = (node: PlaceNode | undefined): string[] =>
      node ? [node.name, ...node.children.flatMap(below)] : [];
    // The church under the village does not pass: it is not shown.
    expect(below(kept[0])).not.toContain("Kirche St. Nikolai");
    expect(below(kept[0])).toContain("Lindenthal");
  });

  test("says which places are located", async () => {
    const { snapshot } = await loadDemo();
    const tree = buildPlaceTree(snapshot);
    for (const place of snapshot.places.values()) {
      expect(tree.byId.get(place.id)?.located).toBe(
        place.lat !== null && place.lng !== null
      );
    }
  });
});
