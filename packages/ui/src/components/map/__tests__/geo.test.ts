import { describe, expect, test } from "bun:test";

import { createDemoTree, openTreeStore, placeLabel } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { buildJourney, coordinatesOf } from "../geo";

const load = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  const snapshot = await store.snapshot();
  const places = [...snapshot.places.values()];
  const located = places.filter((place) => place.lat !== null);
  const inherited = places.find(
    (place) =>
      place.lat === null &&
      place.parentId !== null &&
      snapshot.places.get(place.parentId)?.lat !== null
  );
  return { inherited, located, snapshot };
};

describe("coordinatesOf", () => {
  test("own coordinates are exact, inherited ones approximate", async () => {
    const { snapshot, located, inherited } = await load();
    const [first] = located;
    expect(coordinatesOf(snapshot, first?.id)).toEqual({
      approximate: false,
      lat: first?.lat ?? 0,
      lng: first?.lng ?? 0,
    });
    if (inherited) {
      expect(coordinatesOf(snapshot, inherited.id)?.approximate).toBe(true);
    }
    expect(coordinatesOf(snapshot, null)).toBeNull();
    expect(coordinatesOf(snapshot, "missing")).toBeNull();
  });
});

describe("buildJourney", () => {
  test("numbers stops chronologically and merges repeated places", async () => {
    const { snapshot, located } = await load();
    const [a, b] = located;
    if (!(a && b)) {
      throw new Error(`Demo needs two located places, got ${located.length}`);
    }
    const visit = (placeId: string | null, sort: number | null) => ({
      key: `${placeId}:${sort}`,
      placeId,
      sort,
      title: placeId ? placeLabel(snapshot, placeId) : "",
      when: "",
    });
    const journey = buildJourney(snapshot, [
      visit(b.id, 30),
      visit(a.id, 10),
      visit(a.id, 20),
      visit(b.id, null),
      visit(a.id, 40),
      visit("missing", 5),
      visit(null, 1),
    ]);
    expect(journey.stops.map((stop) => [stop.placeId, stop.number])).toEqual([
      [a.id, 1],
      [b.id, 2],
    ]);
    expect(journey.stops[0]?.visits).toHaveLength(3);
    expect(journey.stops[1]?.visits).toHaveLength(2);
    expect(journey.path).toEqual([
      [a.lng ?? 0, a.lat ?? 0],
      [b.lng ?? 0, b.lat ?? 0],
      [a.lng ?? 0, a.lat ?? 0],
    ]);
    expect(journey.unplaced).toBe(1);
  });
});
