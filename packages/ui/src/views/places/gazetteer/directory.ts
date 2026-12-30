import { LOCALES, plainName } from "@urahn/core";
import type { PlaceType } from "@urahn/core";

/*
 * The place directory that comes with the app: the places of GeoNames,
 * packed into `gazetteer.bin` by `packages/ui/scripts/gazetteer.ts`. It is
 * a text of lines, read from top to bottom, each inside the ones before:
 *
 *   *DE                                   a country
 *   +Sachsen  Saxony  …                   a state, in the languages of the app
 *   -Landkreis Görlitz                    a county, or nothing
 *   Freital  T15  51002  13649  town  …   a place
 *
 * The cells of a place, between tabs, are its name, its kind (`KINDS`) with
 * the size, latitude and longitude in thousandths, the town it belongs to
 * (of a part of a town with where that is: `Dresden|51050|13738`), and its
 * other names. The size is the power of two its inhabitants come to.
 */

/** A place of the directory. */
export interface DirectoryPlace {
  name: string;
  /** What else it is called or was. */
  others: readonly string[];
  type: PlaceType;
  /** `null` for a state and a country. */
  position: { lat: number; lng: number } | null;
  /** How many live there, as a power of two; 0 when nobody counted. */
  size: number;
  /** The town or municipality it belongs to, if it is not that itself. */
  town: string;
  /** Where that town is, of a part of one. */
  townPosition?: { lat: number; lng: number };
  county: string;
  /** One name for all languages, or one for each of `LOCALES`. */
  state: readonly string[];
  /** ISO 3166, "DE". */
  country: string;
}

const KINDS: Readonly<Record<string, PlaceType>> = {
  D: "district",
  O: "other",
  T: "city",
  V: "village",
};

export const SCALE = 1000;

const COUNTRY = "*";
const STATE = "+";
const COUNTY = "-";
const NO_NAMES: readonly string[] = [];

/** What people write for a country besides its name. */
const ALSO_CALLED: Readonly<Record<string, readonly string[]>> = {
  CZ: ["Tschechische Republik", "Czech Republic", "Česko"],
  DE: ["Bundesrepublik Deutschland", "BRD"],
  GB: ["UK", "Großbritannien", "Great Britain"],
  NL: ["Holland"],
  PL: ["Polska"],
  US: [
    "USA",
    "U.S.A.",
    "US",
    "Vereinigte Staaten von Amerika",
    "United States of America",
  ],
};

/** The names of a country: in the languages of the app, in their order; others. */
export const countryNames = (code: string): string[] => [
  ...LOCALES.map(
    (locale) => new Intl.DisplayNames(locale, { type: "region" }).of(code) ?? ""
  ),
  ...(ALSO_CALLED[code] ?? []),
];

const positionOf = (lat?: string, lng?: string) => ({
  lat: Number(lat) / SCALE,
  lng: Number(lng) / SCALE,
});

const placeOf = (
  cells: readonly string[],
  around: Pick<DirectoryPlace, "country" | "county" | "state">
): DirectoryPlace => {
  const [name = "", kind = "", lat, lng, within = "", ...others] = cells;
  const [town = "", townLat, townLng] = within.split("|");
  return {
    ...around,
    name,
    others,
    position: positionOf(lat, lng),
    size: Number(kind.slice(1)),
    town,
    ...(townLat ? { townPosition: positionOf(townLat, townLng) } : {}),
    type: KINDS[kind.charAt(0)] ?? "other",
  };
};

/**
 * What a name adds to tell the place from others: "Neustadt in Sachsen",
 * "Neustadt an der Aisch", "Neustadt (Hessen)", "Lauterbach/Schwarzwald".
 */
const ADDITION =
  /(?<=\S)(?: (?:am|an|auf|bei|im|in|nad|ob|pod|unter|vor)(?: de[mnr])? |\s?[(/]).*$/u;

/** The names, and what is left of each without such an addition. */
const withShortNames = (called: readonly string[]): string[] =>
  called.flatMap((name) => {
    const short = name.replace(ADDITION, "");
    return short === name ? [name] : [name, short];
  });

/** Where the names in the cells of a place go on after its own. */
const FIRST_OTHER = 5;

const PLAIN = /^[a-z]+(?: [a-z]+)*$/u;

/** `plainName`, without its work for the many names that need none. */
const fastPlainName = (name: string): string => {
  const lower = name.toLowerCase();
  return PLAIN.test(lower) ? lower : plainName(name);
};

export type Found = Map<string, DirectoryPlace[]>;

/**
 * The places, states and countries called one of `names`, which are written
 * as `plainName` writes them. Reads the whole text once: that takes about a
 * second, so it runs in a worker.
 */
export const findNamed = (text: string, names: ReadonlySet<string>): Found => {
  const found: Found = new Map([...names].map((name) => [name, []]));
  const add = (called: readonly string[], place: () => DirectoryPlace) => {
    const keys = new Set(
      called.map(fastPlainName).filter((key) => names.has(key))
    );
    if (keys.size > 0) {
      const made = place();
      for (const key of keys) {
        found.get(key)?.push(made);
      }
    }
  };
  const area = { others: [], position: null, size: 0, town: "" };
  /** What the lines read so far say of the next place. */
  const at = { country: "", county: "", state: NO_NAMES };
  const readPlace = (line: string): void => {
    const cells = line.split("\t");
    const called = [cells[0] ?? "", ...cells.slice(FIRST_OTHER)];
    add(withShortNames(called), () => placeOf(cells, at));
  };
  const readState = (line: string): void => {
    at.state = line === STATE ? NO_NAMES : line.slice(1).split("\t");
    at.county = "";
    add(at.state, () => ({
      ...area,
      ...at,
      name: at.state[0] ?? "",
      type: "state",
    }));
  };
  const readCountry = (line: string): void => {
    at.country = line.slice(1);
    at.county = "";
    at.state = NO_NAMES;
    const called = countryNames(at.country);
    add(called, () => ({
      ...area,
      ...at,
      name: called[0] ?? at.country,
      type: "country",
    }));
  };
  for (const line of text.split("\n")) {
    const mark = line.charAt(0);
    if (mark === COUNTY) {
      at.county = line.slice(1);
    } else if (mark === STATE) {
      readState(line);
    } else if (mark === COUNTRY) {
      readCountry(line);
    } else {
      readPlace(line);
    }
  }
  return found;
};
