import { createReadStream } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";

import { languageOfCountry } from "../src/components/map/geocode";

/*
 * Makes the place directory the app brings along
 * (`src/views/places/gazetteer/gazetteer.bin`) from the free data of
 * GeoNames (CC BY 4.0). Run it by hand to renew the directory:
 *
 *   bun packages/ui/scripts/gazetteer.ts <folder>
 *
 * The folder holds the unpacked files of
 * https://download.geonames.org/export/dump/: DE.txt, AT.txt, CH.txt,
 * CZ.txt, PL.txt, cities500.txt and alternateNamesV2.txt. The format is
 * read by `src/views/places/gazetteer/directory.ts`, which describes it.
 */

/** Every place of these is in it, of the rest of the world the towns. */
const WHOLE = ["DE", "AT", "CH", "CZ", "PL"];
const LOCALES = ["de", "en", "es", "fr", "pt"];
/** The languages places are found by, besides those of the app. */
const LANGUAGES = new Set(["", ...LOCALES, "cs", "la", "pl"]);

/** GeoNames' columns of a place. */
const COLUMN = {
  admin1: 10,
  admin2: 11,
  admin3: 12,
  admin4: 13,
  code: 7,
  country: 8,
  feature: 6,
  id: 0,
  lat: 4,
  lng: 5,
  name: 1,
  population: 14,
} as const;

/** No longer inhabited, or no place of its own. */
const LEFT_OUT = new Set(["PPLCH", "PPLR", "PPLS"]);
/** Capitals, seats of a state or a county: towns whatever their size. */
const TOWN_CODES = new Set(["PPLC", "PPLA", "PPLA2", "PPLA3"]);
const TOWN_SIZE = 10_000;
/** Below that a place without a sign of a town is taken for a village. */
const VILLAGE_SIZE = 1000;

/** In the file of names: whether one is colloquial, and whether historic. */
const FIRST_FLAG = 6;

/** Words that make a state's name longer than anybody says it. */
const STATE_WORDS =
  /^(?:Freie und Hansestadt|Freie Hansestadt|Land|Kanton) (?=\p{Lu})/u;
/** A town that is its own county: the county says nothing. */
const TOWN_COUNTY = /^(?:Kreisfreie Stadt|Stadtkreis) |, .*[Ss]tadt/u;

/** The level that is a county: districts in Germany are the third. */
const countyCode = (row: readonly string[]): string => {
  const cell = (name: keyof typeof COLUMN) => row[COLUMN[name]] ?? "";
  const parts = [cell("country"), cell("admin1"), cell("admin2")];
  return (cell("country") === "DE" ? [...parts, cell("admin3")] : parts).join(
    "."
  );
};

const LATIN = /^[\p{Script=Latin}\p{M}\p{N}\p{P}\p{Zs}]+$/u;

const linesOf = (file: string) =>
  createInterface({
    crlfDelay: Number.POSITIVE_INFINITY,
    input: createReadStream(file),
  });

/** In the rest of the world, only what has as many people. */
const WORLD_SIZE = 1000;
/** What lies in a municipality of that size is a part of a town. */
const CITY_SIZE = 50_000;

/** `T` town, `V` village, `D` part of a town, `O` nobody can say. */
const kindOf = (code: string, population: number, inCity: boolean): string => {
  if (code === "PPLX" || (inCity && code === "PPL")) {
    return "D";
  }
  if (TOWN_CODES.has(code) || population >= TOWN_SIZE) {
    return "T";
  }
  const isSmall = population < VILLAGE_SIZE;
  return isSmall && (code === "PPL" || code === "PPLA4") ? "V" : "O";
};

interface StateName {
  name: string;
  preferred: boolean;
}

interface AreaNames {
  /** By the language of the app. */
  byLocale: Map<string, StateName>;
}

const folder = process.argv.at(2);
if (!folder) {
  throw new Error("Name the folder with the files of GeoNames");
}

const places = new Map<string, string[]>();
/** States and counties by their codes, municipalities by theirs. */
const states = new Map<string, { id: string; name: string }>();
const counties = new Map<string, string>();
const towns = new Map<string, { name: string; population: number }>();

const townCode = (row: readonly string[]): string =>
  [countyCode(row), row[COLUMN.admin4]].join(".");

for (const file of [...WHOLE, "cities500"]) {
  for await (const line of linesOf(path.join(folder, `${file}.txt`))) {
    const row = line.split("\t");
    const code = row[COLUMN.code] ?? "";
    const id = row[COLUMN.id] ?? "";
    const name = row[COLUMN.name] ?? "";
    const isCounty = code === (row[COLUMN.country] === "DE" ? "ADM3" : "ADM2");
    if (code === "ADM1") {
      states.set(`${row[COLUMN.country]}.${row[COLUMN.admin1]}`, { id, name });
    } else if (isCounty) {
      if (!TOWN_COUNTY.test(name)) {
        counties.set(countyCode(row), name);
      }
    } else if (code === "ADM4") {
      // "Hannover, Landeshauptstadt"
      const [town = name] = name.split(",");
      towns.set(townCode(row), {
        name: town,
        population: Number(row[COLUMN.population]),
      });
    } else if (
      row[COLUMN.feature] === "P" &&
      !LEFT_OUT.has(code) &&
      (file !== "cities500" || Number(row[COLUMN.population]) >= WORLD_SIZE)
    ) {
      places.set(id, row);
    }
  }
}
// The states of the other countries come from a list of their own.
for await (const line of linesOf(path.join(folder, "admin1.txt"))) {
  const [code = "", name = "", , id = ""] = line.split("\t");
  if (!states.has(code)) {
    states.set(code, { id, name });
  }
}

const stateIds = new Set([...states.values()].map(({ id }) => id));
const stateNames = new Map<string, AreaNames>();
const otherNames = new Map<string, Set<string>>();
/** What a place is called on the spot: GeoNames says "Munich". */
const localNames = new Map<string, StateName[]>();
/** Places whose name GeoNames gives in English. */
const inEnglish = new Set<string>();
for await (const line of linesOf(path.join(folder, "alternateNamesV2.txt"))) {
  const cells = line.split("\t");
  const [, id = "", language = "", name = "", preferred] = cells;
  const [colloquial, old] = cells.slice(FIRST_FLAG);
  if (stateIds.has(id) && LOCALES.includes(language) && colloquial !== "1") {
    const names = stateNames.get(id) ?? {
      byLocale: new Map<string, StateName>(),
    };
    const known = names.byLocale.get(language);
    if (!known || (preferred === "1" && !known.preferred)) {
      names.byLocale.set(language, { name, preferred: preferred === "1" });
    }
    stateNames.set(id, names);
  }
  const country = places.get(id)?.[COLUMN.country] ?? "";
  if (language === "en" && places.get(id)?.[COLUMN.name] === name) {
    inEnglish.add(id);
  }
  if (
    country !== "" &&
    language === languageOfCountry(country) &&
    LATIN.test(name) &&
    colloquial !== "1" &&
    old !== "1"
  ) {
    localNames.set(id, [
      ...(localNames.get(id) ?? []),
      { name, preferred: preferred === "1" },
    ]);
  }
  if (places.has(id) && LANGUAGES.has(language) && LATIN.test(name)) {
    const names = otherNames.get(id) ?? new Set();
    names.add(name);
    otherNames.set(id, names);
  }
}

const nameOf = (id: string, said: string): string => {
  const local = localNames.get(id) ?? [];
  if (!inEnglish.has(id) || local.some(({ name }) => name === said)) {
    return said;
  }
  return (local.find(({ preferred }) => preferred) ?? local[0])?.name ?? said;
};

const cellsOf = (row: readonly string[]): string => {
  const cell = (name: keyof typeof COLUMN) => row[COLUMN[name]] ?? "";
  const name = nameOf(cell("id"), cell("name"));
  const others = [
    ...new Set([cell("name"), ...(otherNames.get(cell("id")) ?? [])]),
  ].filter((other) => other !== name);
  const population = Number(cell("population"));
  const around = towns.get(townCode(row));
  const isItself =
    !around || [name, ...others].some((said) => said === around.name);
  const town = isItself ? "" : around.name;
  const kind = kindOf(
    cell("code"),
    population,
    !isItself && around.population >= CITY_SIZE
  );
  const cells = [
    name,
    `${kind}${population > 0 ? Math.round(Math.log2(population)) : 0}`,
    String(Math.round(Number(cell("lat")) * 1000)),
    String(Math.round(Number(cell("lng")) * 1000)),
    town,
    ...others.toSorted(),
  ];
  return cells.join("\t").trimEnd();
};

const groups = new Map<string, Map<string, Map<string, string[]>>>();
for (const row of places.values()) {
  const country = row[COLUMN.country] ?? "";
  const state = `${country}.${row[COLUMN.admin1]}`;
  // Elsewhere in the world the state says enough.
  const county = WHOLE.includes(country)
    ? (counties.get(countyCode(row)) ?? "")
    : "";
  const inCountry =
    groups.get(country) ?? new Map<string, Map<string, string[]>>();
  const inState = inCountry.get(state) ?? new Map<string, string[]>();
  const inCounty = inState.get(county) ?? [];
  inCounty.push(cellsOf(row));
  inState.set(county, inCounty);
  inCountry.set(state, inState);
  groups.set(country, inCountry);
}

const byKey = <Value>(map: ReadonlyMap<string, Value>): [string, Value][] =>
  [...map].toSorted(([a], [b]) => (a < b ? -1 : 1));

const stateLine = (code: string): string => {
  const state = states.get(code);
  if (!state) {
    return "+";
  }
  const names = stateNames.get(state.id)?.byLocale;
  const said = LOCALES.map((locale) =>
    (names?.get(locale)?.name ?? state.name).replace(STATE_WORDS, "")
  );
  return `+${new Set(said).size === 1 ? said[0] : said.join("\t")}`;
};

const lines: string[] = [];
for (const [country, inCountry] of byKey(groups)) {
  lines.push(`*${country}`);
  for (const [state, inState] of byKey(inCountry)) {
    lines.push(stateLine(state));
    for (const [county, inCounty] of byKey(inState)) {
      lines.push(`-${county}`, ...inCounty.toSorted());
    }
  }
}

const target = path.join(
  import.meta.dirname,
  "../src/views/places/gazetteer/gazetteer.bin"
);
const packed = Bun.gzipSync(lines.join("\n"), { level: 9 });
await Bun.write(target, packed);
process.stdout.write(`${places.size} places, ${packed.byteLength} bytes\n`);
