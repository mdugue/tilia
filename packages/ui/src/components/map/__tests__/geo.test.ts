import { afterEach, describe, expect, test } from "bun:test";

import { createDemoTree, openTreeStore, placeLabel } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { buildJourney, coordinatesOf } from "../geo";
import { geocode, parseGeocodeHits } from "../geocode";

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

describe("parseGeocodeHits", () => {
  test("keeps well-formed entries only", () => {
    expect(
      parseGeocodeHits([
        { display_name: "Leipzig, Sachsen", lat: "51.34", lon: "12.37" },
        { display_name: "broken", lat: "x", lon: "1" },
        { lat: "1", lon: "1" },
        null,
      ])
    ).toEqual([{ label: "Leipzig, Sachsen", lat: 51.34, lng: 12.37 }]);
    expect(parseGeocodeHits({ error: "nope" })).toEqual([]);
  });

  test("names a place once even when it is several areas", () => {
    expect(
      parseGeocodeHits([
        { display_name: "Spandau, Berlin", lat: "52.53", lon: "13.2" },
        { display_name: "Spandau, Berlin", lat: "52.54", lon: "13.19" },
      ])
    ).toEqual([{ label: "Spandau, Berlin", lat: 52.53, lng: 13.2 }]);
  });
});

describe("geocode", () => {
  const realFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  /** Answers like Nominatim: settlements only where asked for. */
  const fakeNominatim = (answers: {
    settlement: unknown[];
    all: unknown[];
  }) => {
    const asked: (string | null)[] = [];
    const fake = async (input: Parameters<typeof fetch>[0]) => {
      const featureType = new URL(
        input instanceof Request ? input.url : input
      ).searchParams.get("featureType");
      asked.push(featureType);
      const body =
        featureType === "settlement" ? answers.settlement : answers.all;
      return await Promise.resolve(Response.json(body));
    };
    globalThis.fetch = Object.assign(fake, {
      preconnect: realFetch.preconnect,
    });
    return asked;
  };

  const district = {
    display_name: "Spandau, Berlin",
    lat: "52.5",
    lon: "13.2",
  };
  const station = {
    display_name: "Berlin-Spandau, Seegefelder Straße",
    lat: "52.53",
    lon: "13.19",
  };

  test("prefers a district over a station of the same name", async () => {
    const asked = fakeNominatim({ all: [station], settlement: [district] });
    const hits = await geocode("Berlin-Spandau", "de");
    expect(hits.map((hit) => hit.label)).toEqual(["Spandau, Berlin"]);
    expect(asked).toEqual(["settlement"]);
  });

  test("looks everywhere when no settlement fits", async () => {
    const asked = fakeNominatim({ all: [station], settlement: [] });
    const hits = await geocode("Bahnhof Spandau", "de");
    expect(hits.map((hit) => hit.label)).toEqual([station.display_name]);
    expect(asked).toEqual(["settlement", null]);
  });

  test("a building is looked for everywhere at once", async () => {
    const asked = fakeNominatim({ all: [station], settlement: [district] });
    await geocode("St. Marien, Lübeck", "de", { building: true });
    expect(asked).toEqual([null]);
  });
});
