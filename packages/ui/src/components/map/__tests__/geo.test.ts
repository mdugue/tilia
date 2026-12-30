import { describe, expect, test } from "bun:test";

import { createDemoTree, openTreeStore, placeLabel } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { buildJourney, coordinatesOf, isOnEarth } from "../geo";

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

  test("a latitude beyond the poles is nowhere, the place around it is", async () => {
    const { snapshot, located, inherited } = await load();
    const [first] = located;
    if (!(first && inherited)) {
      throw new Error("Demo needs a located place and one inside another");
    }
    expect(isOnEarth({ lat: 513.4, lng: 12.4 })).toBe(false);
    expect(isOnEarth({ lat: -90, lng: 180 })).toBe(true);
    const places = new Map(snapshot.places)
      .set(first.id, { ...first, lat: 513.4, parentId: null })
      .set(inherited.id, { ...inherited, lat: 513.4, lng: 12.4 });
    const broken = { ...snapshot, places };
    expect(coordinatesOf(broken, first.id)).toBeNull();
    expect(coordinatesOf(broken, inherited.id)?.approximate).toBe(true);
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
    expect(journey.steps.map(({ stop }) => stop.number)).toEqual([1, 1, 2, 1]);
    expect(journey.unplaced).toBe(1);
  });
});
