import type { PlaceType } from "@urahn/core";

import { delay } from "../../lib/delay";
import { isRecord } from "../../lib/stored";

/** A place around a hit, as the service names it today. */
export interface GeocodeLevel {
  name: string;
  type: PlaceType;
  /** What it is called in the other languages of the app, if known. */
  also?: readonly string[];
  /** Where it is, if known. */
  position?: { lat: number; lng: number };
}

export interface GeocodeName {
  name: string;
  language: string | null;
}

export interface GeocodeHit {
  /** The name in the language of the app. */
  name: string;
  /** Name and everything around it in one line, to tell hits apart. */
  label: string;
  lat: number;
  lng: number;
  /** `other` when the service's kind has no counterpart here. */
  type: PlaceType;
  /** What it lies in, innermost first. */
  levels: GeocodeLevel[];
  /** What it is called there, and was called before. */
  names: GeocodeName[];
}

const LIMIT = 5;

/** Parts of Nominatim's address, innermost first. */
const LEVELS: readonly (readonly [key: string, type: PlaceType])[] = [
  ["neighbourhood", "district"],
  ["quarter", "district"],
  ["suburb", "district"],
  ["borough", "district"],
  ["city_district", "district"],
  ["hamlet", "village"],
  ["village", "village"],
  ["town", "city"],
  ["city", "city"],
  ["municipality", "municipality"],
  ["county", "county"],
  ["district", "county"],
  ["state_district", "region"],
  ["region", "region"],
  ["state", "state"],
  ["country", "country"],
];

const TYPES: ReadonlyMap<string, PlaceType> = new Map([
  ...LEVELS,
  ["isolated_dwelling", "village"],
]);

/** What Nominatim calls anything that stands in a place. */
const BUILDING_CATEGORIES: ReadonlySet<string> = new Set([
  "amenity",
  "building",
  "historic",
  "landuse",
  "leisure",
  "man_made",
  "office",
  "railway",
  "shop",
  "tourism",
]);

/** A country, a state and a region may be called like a town in them. */
const MAY_SHARE_NAME: ReadonlySet<PlaceType> = new Set([
  "country",
  "region",
  "state",
]);

/** The language of the names on the spot, where a country has one. */
const LANGUAGE_OF: Readonly<Record<string, string>> = {
  at: "de",
  au: "en",
  br: "pt",
  cz: "cs",
  de: "de",
  dk: "da",
  ee: "et",
  es: "es",
  fr: "fr",
  gb: "en",
  gr: "el",
  hr: "hr",
  hu: "hu",
  it: "it",
  lt: "lt",
  lv: "lv",
  nl: "nl",
  no: "no",
  pl: "pl",
  pt: "pt",
  ro: "ro",
  rs: "sr",
  ru: "ru",
  se: "sv",
  si: "sl",
  sk: "sk",
  tr: "tr",
  ua: "uk",
  us: "en",
};

/** The language a place's own name is in; null where a country has several. */
export const languageOfCountry = (code: string): string | null =>
  LANGUAGE_OF[code.toLowerCase()] ?? null;

const OLD_NAME = /^old_name(?::(?<language>[a-z]{2,3}))?$/u;

const textOf = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

const typeOf = (entry: Record<string, unknown>): PlaceType => {
  const type = TYPES.get(textOf(entry.addresstype));
  if (type) {
    return type;
  }
  return BUILDING_CATEGORIES.has(textOf(entry.category)) ? "building" : "other";
};

const levelsOf = (
  address: Record<string, unknown>,
  self: { name: string; type: PlaceType }
): GeocodeLevel[] => {
  const levels: GeocodeLevel[] = [];
  const hasState = textOf(address.state) !== "";
  for (const [key, type] of LEVELS) {
    const name = textOf(address[key]);
    // "Metropolitanes Frankreich" around a state says nothing.
    const isIdle = name === "" || (key === "region" && hasState);
    // The address names the hit itself too, sometimes twice.
    const isSelf =
      name === self.name && (type === self.type || !MAY_SHARE_NAME.has(type));
    const inner = levels.at(-1);
    // One area on two levels is said once; the state around the city of
    // Salzburg is another place than the city.
    const isSaid =
      inner?.name === name &&
      (!MAY_SHARE_NAME.has(type) || MAY_SHARE_NAME.has(inner.type));
    if (!isIdle && !isSelf && !isSaid) {
      levels.push({ name, type });
    }
  }
  return levels;
};

const namesOf = (
  details: Record<string, unknown>,
  {
    name,
    country,
    language,
  }: { name: string; country: string; language: string }
): GeocodeName[] => {
  const names: GeocodeName[] = [];
  const add = (text: string, spoken: string | null) => {
    if (text !== "" && !names.some((other) => other.name === text)) {
      names.push({ language: spoken, name: text });
    }
  };
  const local = textOf(details.name);
  const spoken = languageOfCountry(country);
  const said = spoken === null ? "" : textOf(details[`name:${spoken}`]);
  add(local, said === "" || said === local ? spoken : null);
  add(name, language);
  add(textOf(details["name:la"]), "la");
  for (const [key, value] of Object.entries(details)) {
    const old = OLD_NAME.exec(key);
    if (old) {
      for (const part of textOf(value).split(";")) {
        add(part.trim(), old.groups?.language ?? null);
      }
    }
  }
  return names;
};

/** Reads Nominatim's answer defensively; anything unexpected is dropped. */
export const parseGeocodeHits = (
  payload: unknown,
  language: string
): GeocodeHit[] => {
  if (!Array.isArray(payload)) {
    return [];
  }
  const hits: GeocodeHit[] = [];
  for (const entry of payload) {
    if (!isRecord(entry)) {
      continue;
    }
    const lat = Number(entry.lat);
    const lng = Number(entry.lon);
    const label = textOf(entry.display_name);
    const isNew = label !== "" && !hits.some((hit) => hit.label === label);
    if (isNew && Number.isFinite(lat) && Number.isFinite(lng)) {
      const name = textOf(entry.name) || (label.split(",")[0] ?? label);
      const type = typeOf(entry);
      const address = isRecord(entry.address) ? entry.address : {};
      const details = isRecord(entry.namedetails) ? entry.namedetails : {};
      hits.push({
        label,
        lat,
        levels: levelsOf(address, { name, type }),
        lng,
        name,
        names: namesOf(details, {
          country: textOf(address.country_code),
          language,
          name,
        }),
        type,
      });
    }
  }
  return hits;
};

/**
 * Nominatim's own filter for inhabited places, from a state down to a
 * neighbourhood: "Berlin-Spandau" then finds the district, not the station
 * of that name.
 */
const SETTLEMENT = "settlement";

/** Nominatim answers one request a second at the most. */
const PAUSE_MS = 1000;
let nextAt = 0;

const myTurn = async (): Promise<void> => {
  const wait = nextAt - Date.now();
  nextAt = Math.max(nextAt, Date.now()) + PAUSE_MS;
  if (wait > 0) {
    await delay(wait);
  }
};

interface LookupQuestion {
  /** The name with the places around it. */
  query: string;
  /** The name alone, asked for when nothing fits with what is around it. */
  name: string;
  /** A building is looked for among all places, not settlements first. */
  building?: boolean;
}

/**
 * Looks a place name up at OpenStreetMap's Nominatim, or at the service
 * that answers like it. Only ever called on an explicit click: the query
 * leaves the device. Towns, districts and regions are asked for first;
 * only when none fits (a country, a church, a cemetery) or the place is a
 * building does everything else count. An older district around the place
 * may be unknown there, so the name alone is asked for last.
 */
export const geocode = async (
  { query, name, building = false }: LookupQuestion,
  language: string,
  endpoint: string
): Promise<GeocodeHit[]> => {
  const search = async (
    text: string,
    featureType: string | null
  ): Promise<GeocodeHit[]> => {
    await myTurn();
    const url = new URL(endpoint);
    url.searchParams.set("q", text);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", String(LIMIT));
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("namedetails", "1");
    url.searchParams.set("accept-language", language);
    if (featureType !== null) {
      url.searchParams.set("featureType", featureType);
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Geocoding failed with status ${response.status}`);
    }
    const payload: unknown = await response.json();
    return parseGeocodeHits(payload, language);
  };
  if (!building) {
    const settlements = await search(query, SETTLEMENT);
    if (settlements.length > 0) {
      return settlements;
    }
  }
  const all = await search(query, null);
  if (all.length > 0 || name === query) {
    return all;
  }
  return await search(name, building ? null : SETTLEMENT);
};
