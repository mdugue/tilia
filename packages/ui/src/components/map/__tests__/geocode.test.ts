import { afterEach, beforeEach, describe, expect, test } from "bun:test";

import { geocode, parseGeocodeHits } from "../geocode";
import { NOMINATIM, parseService } from "../lookup-service";

/** One entry of Nominatim's answer, with what the test is about. */
const entry = (fields: Record<string, unknown>) => ({
  display_name: "Freital, Sachsen, Deutschland",
  lat: "51.0159",
  lon: "13.6503",
  ...fields,
});

describe("parseGeocodeHits", () => {
  test("keeps well-formed entries only", () => {
    const hits = parseGeocodeHits(
      [
        { display_name: "Leipzig, Sachsen", lat: "51.34", lon: "12.37" },
        { display_name: "broken", lat: "x", lon: "1" },
        { lat: "1", lon: "1" },
        null,
      ],
      "de"
    );
    expect(hits).toEqual([
      {
        label: "Leipzig, Sachsen",
        lat: 51.34,
        levels: [],
        lng: 12.37,
        name: "Leipzig",
        names: [{ language: "de", name: "Leipzig" }],
        type: "other",
      },
    ]);
    expect(parseGeocodeHits({ error: "nope" }, "de")).toEqual([]);
  });

  test("names a place once even when it is several areas", () => {
    const hits = parseGeocodeHits(
      [
        { display_name: "Spandau, Berlin", lat: "52.53", lon: "13.2" },
        { display_name: "Spandau, Berlin", lat: "52.54", lon: "13.19" },
      ],
      "de"
    );
    expect(hits.map((hit) => hit.lat)).toEqual([52.53]);
  });

  test("reads kind and levels, without the place itself among them", () => {
    const [hit] = parseGeocodeHits(
      [
        entry({
          address: {
            country: "Deutschland",
            country_code: "de",
            county: "Sächsische Schweiz-Osterzgebirge",
            postcode: "01705",
            state: "Sachsen",
            town: "Freital",
          },
          addresstype: "town",
          category: "boundary",
          name: "Freital",
        }),
      ],
      "de"
    );
    expect(hit?.type).toBe("city");
    expect(hit?.levels).toEqual([
      { name: "Sächsische Schweiz-Osterzgebirge", type: "county" },
      { name: "Sachsen", type: "state" },
      { name: "Deutschland", type: "country" },
    ]);
  });

  test("drops the region that only wraps the states of France", () => {
    const [hit] = parseGeocodeHits(
      [
        entry({
          address: {
            country: "Frankreich",
            county: "Orne",
            region: "Metropolitanes Frankreich",
            state: "Normandie",
            town: "Vimoutiers",
          },
          addresstype: "town",
          name: "Vimoutiers",
        }),
      ],
      "de"
    );
    expect(hit?.levels.map((level) => level.name)).toEqual([
      "Orne",
      "Normandie",
      "Frankreich",
    ]);
  });

  test("keeps the region where a country has no states", () => {
    const [hit] = parseGeocodeHits(
      [
        entry({
          address: {
            country: "Tschechien",
            district: "Okres Chomutov",
            region: "Nordwesten",
            town: "Komotau",
          },
          addresstype: "town",
          name: "Komotau",
        }),
      ],
      "de"
    );
    expect(hit?.levels.map((level) => level.type)).toEqual([
      "county",
      "region",
      "country",
    ]);
  });

  test("a city stays inside the state of the same name", () => {
    const [hit] = parseGeocodeHits(
      [
        entry({
          address: {
            city: "Salzburg",
            country: "Österreich",
            state: "Salzburg",
          },
          addresstype: "city",
          name: "Salzburg",
        }),
      ],
      "de"
    );
    expect(hit?.levels.map((level) => level.name)).toEqual([
      "Salzburg",
      "Österreich",
    ]);
  });

  test("a district keeps the state its city is called like", () => {
    const [hit] = parseGeocodeHits(
      [
        entry({
          address: {
            city: "Salzburg",
            country: "Österreich",
            state: "Salzburg",
            suburb: "Altstadt",
          },
          addresstype: "suburb",
          name: "Altstadt",
        }),
      ],
      "de"
    );
    expect(hit?.levels.map((level) => level.type)).toEqual([
      "city",
      "state",
      "country",
    ]);
  });

  test("collects the local, the translated and the old name", () => {
    const [hit] = parseGeocodeHits(
      [
        entry({
          address: { city: "Breslau", country: "Polen", country_code: "pl" },
          addresstype: "city",
          name: "Breslau",
          namedetails: {
            name: "Wrocław",
            "name:de": "Breslau",
            "name:la": "Vratislavia",
            old_name: "Presslau",
          },
        }),
      ],
      "de"
    );
    expect(hit?.names).toEqual([
      { language: "pl", name: "Wrocław" },
      { language: "de", name: "Breslau" },
      { language: "la", name: "Vratislavia" },
      { language: null, name: "Presslau" },
    ]);
  });

  test("a church is a building", () => {
    const [hit] = parseGeocodeHits(
      [entry({ addresstype: "amenity", category: "amenity" })],
      "de"
    );
    expect(hit?.type).toBe("building");
  });
});

/** A timer that is up at once: the pause between requests is not waited for. */
const atOnce = (work: () => void): number => {
  queueMicrotask(work);
  return 0;
};

describe("geocode", () => {
  const realFetch = globalThis.fetch;
  const realTimeout = globalThis.setTimeout;
  beforeEach(() => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the lookup reads nothing from its timer
    globalThis.setTimeout = atOnce as unknown as typeof setTimeout;
  });
  afterEach(() => {
    globalThis.fetch = realFetch;
    globalThis.setTimeout = realTimeout;
  });

  /** Answers like Nominatim: settlements only where asked for. */
  const fakeNominatim = (
    answer: (query: string, featureType: string | null) => unknown[]
  ) => {
    const asked: [query: string | null, featureType: string | null][] = [];
    const fake = async (input: Parameters<typeof fetch>[0]) => {
      const { searchParams } = new URL(
        input instanceof Request ? input.url : input
      );
      const query = searchParams.get("q") ?? "";
      const featureType = searchParams.get("featureType");
      asked.push([query, featureType]);
      return await Promise.resolve(Response.json(answer(query, featureType)));
    };
    globalThis.fetch = Object.assign(fake, {
      preconnect: realFetch.preconnect,
    });
    return asked;
  };

  const district = { display_name: "Spandau, Berlin", lat: "52.5", lon: "13" };
  const station = {
    display_name: "Berlin-Spandau, Seegefelder Straße",
    lat: "52.53",
    lon: "13.19",
  };
  const either = (_query: string, featureType: string | null) =>
    featureType === "settlement" ? [district] : [station];

  test("prefers a district over a station of the same name", async () => {
    const asked = fakeNominatim(either);
    const name = "Berlin-Spandau";
    const hits = await geocode({ name, query: name }, "de", NOMINATIM);
    expect(hits.map((hit) => hit.label)).toEqual(["Spandau, Berlin"]);
    expect(asked).toEqual([[name, "settlement"]]);
  });

  test("looks everywhere when no settlement fits", async () => {
    const asked = fakeNominatim((_query, featureType) =>
      featureType === null ? [station] : []
    );
    const name = "Bahnhof Spandau";
    const hits = await geocode({ name, query: name }, "de", NOMINATIM);
    expect(hits.map((hit) => hit.label)).toEqual([station.display_name]);
    expect(asked).toEqual([
      [name, "settlement"],
      [name, null],
    ]);
  });

  test("a building is looked for everywhere at once", async () => {
    const asked = fakeNominatim(either);
    const query = "St. Marien, Lübeck";
    await geocode(
      { building: true, name: "St. Marien", query },
      "de",
      NOMINATIM
    );
    expect(asked).toEqual([[query, null]]);
  });

  test("asks for the name alone when what is around it is unknown", async () => {
    const asked = fakeNominatim((query) =>
      query === "Spandau" ? [district] : []
    );
    const query = "Spandau, Osthavelland";
    const hits = await geocode({ name: "Spandau", query }, "de", NOMINATIM);
    expect(hits).toHaveLength(1);
    expect(asked.at(-1)).toEqual(["Spandau", "settlement"]);
  });
});

describe("parseService", () => {
  test("takes another https service and the switch to off", () => {
    const endpoint = "https://places.example/search";
    expect(parseService({ endpoint })).toBe(endpoint);
    expect(parseService({ endpoint: null })).toBeNull();
  });

  test("stays with Nominatim on anything unexpected", () => {
    const odd = [null, [], {}, { endpoint: 3 }, { endpoint: "http://a.b/c" }];
    expect(odd.map(parseService)).toEqual(odd.map(() => NOMINATIM));
  });
});
