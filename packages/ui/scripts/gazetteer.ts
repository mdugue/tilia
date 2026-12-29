import { createReadStream } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";

import { isLocale, LOCALES } from "@urahn/core";

import { languageOfCountry } from "../src/components/map/geocode";
import { SCALE } from "../src/views/places/gazetteer/directory";

/*
 * Makes the place directory the app brings along
 * (`src/views/places/gazetteer/gazetteer.bin`) from the free data of
 * GeoNames (CC BY 4.0). Run it by hand to renew the directory:
 *
 *   bun packages/ui/scripts/gazetteer.ts <folder>
 *
 * The folder holds the unpacked files of
 * https://download.geonames.org/export/dump/: DE.txt, AT.txt, CH.txt,
 * CZ.txt, PL.txt, cities500.txt and alternateNamesV2.txt, and
 * admin1CodesASCII.txt as admin1.txt. The format is
 * read by `src/views/places/gazetteer/directory.ts`, which describes it.
 */

/** Every place of these is in it, of the rest of the world the towns. */
const WHOLE = ["DE", "AT", "CH", "CZ", "PL"];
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

/**
 * Words that make a state's name longer than anybody says it, in the
 * countries of `WHOLE`: elsewhere they can be needed ("Estado de México").
 */
const STATE_WORDS =
  /^(?:(?:Freie (?:und )?Hansestadt|Bundesland|Land|Kanton|Canton|(?:State|Canton|Free (?:and )?Hanseatic City) of|(?:Estado|Ciudad libre hanseática|Ciudad-estado) de|Cantón (?:del|de los|de)|(?:État|État libre|Ville-État|Ville libre hanséatique) de|Canton (?:des|de|du)) |Canton d[’'])(?=\p{Lu})/u;
/** A town that is its own county: the county says nothing. */
const TOWN_COUNTY = /^(?:Kreisfreie Stadt|Stadtkreis) |, .*[Ss]tadt/u;

const cellOf =
  (row: readonly string[]) =>
  (name: keyof typeof COLUMN): string =>
    row[COLUMN[name]] ?? "";

/** The level that is a county: districts in Germany are the third. */
const countyCode = (row: readonly string[]): string => {
  const cell = cellOf(row);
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

/** Prague is a state and no municipality. */
const PRAGUE = "CZ.52";
/** In Poland a town that is its own county has no level below it. */
const POLISH_COUNTY = /^powiat /iu;

/** The code of the municipality a place lies in, as `towns` holds it. */
const townKey = (row: readonly string[]): string => {
  const state = [row[COLUMN.country], row[COLUMN.admin1]].join(".");
  const codes = [countyCode(row), townCode(row), state];
  return codes.find((code) => towns.has(code)) ?? "";
};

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
      if (row[COLUMN.country] === "PL" && !POLISH_COUNTY.test(name)) {
        const population = Number(row[COLUMN.population]);
        towns.set(countyCode(row), { name, population });
      } else if (!TOWN_COUNTY.test(name)) {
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
towns.set(PRAGUE, { name: "Praha", population: CITY_SIZE });
// The states of the other countries come from a list of their own.
for await (const line of linesOf(path.join(folder, "admin1.txt"))) {
  const [code = "", name = "", , id = ""] = line.split("\t");
  if (!states.has(code)) {
    states.set(code, { id, name });
  }
}

const stateIds = new Set([...states.values()].map(({ id }) => id));
/** By the state and the language of the app. */
const stateNames = new Map<string, Map<string, StateName>>();
const otherNames = new Map<string, Set<string>>();
/** What a place is called on the spot: GeoNames says "Munich". */
const localNames = new Map<string, StateName[]>();
/** Places whose name GeoNames gives in English. */
const inEnglish = new Set<string>();
for await (const line of linesOf(path.join(folder, "alternateNamesV2.txt"))) {
  const cells = line.split("\t");
  const [, id = "", language = "", name = "", preferred] = cells;
  const [colloquial, old] = cells.slice(FIRST_FLAG);
  if (stateIds.has(id) && isLocale(language) && colloquial !== "1") {
    const names = stateNames.get(id) ?? new Map<string, StateName>();
    const known = names.get(language);
    if (!known || (preferred === "1" && !known.preferred)) {
      names.set(language, { name, preferred: preferred === "1" });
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

/** What a place is called, first its own name. */
const namesOf = (row: readonly string[]): string[] => {
  const cell = cellOf(row);
  const name = nameOf(cell("id"), cell("name"));
  return [
    ...new Set([name, cell("name"), ...(otherNames.get(cell("id")) ?? [])]),
  ];
};

const positionOf = (row: readonly string[]): string[] => {
  const cell = cellOf(row);
  return [cell("lat"), cell("lng")].map((degrees) =>
    String(Math.round(Number(degrees) * SCALE))
  );
};

/** The place a municipality is called after: where the town is. */
const centres = new Map<string, readonly string[]>();
for (const row of places.values()) {
  const code = townKey(row);
  const town = towns.get(code);
  const size = (of: readonly string[] | undefined): number =>
    of ? Number(cellOf(of)("population")) : -1;
  if (
    town &&
    size(row) > size(centres.get(code)) &&
    namesOf(row).includes(town.name)
  ) {
    centres.set(code, row);
  }
}

const cellsOf = (row: readonly string[]): string => {
  const cell = cellOf(row);
  const [name = "", ...others] = namesOf(row);
  const population = Number(cell("population"));
  const around = towns.get(townKey(row));
  const isItself =
    !around || [name, ...others].some((said) => said === around.name);
  const kind = kindOf(
    cell("code"),
    population,
    !isItself && around.population >= CITY_SIZE
  );
  const centre = kind === "D" ? centres.get(townKey(row)) : undefined;
  const town = isItself
    ? ""
    : [around.name, ...(centre ? positionOf(centre) : [])].join("|");
  const cells = [
    name,
    `${kind}${population > 0 ? Math.round(Math.log2(population)) : 0}`,
    ...positionOf(row),
    town,
    ...others.toSorted(),
  ];
  return cells.join("\t").trimEnd();
};

/** The places by country, state and county. */
const groups = new Map<string, string[]>();
for (const row of places.values()) {
  const cell = cellOf(row);
  const country = cell("country");
  // Elsewhere in the world the state says enough.
  const county = WHOLE.includes(country)
    ? (counties.get(countyCode(row)) ?? "")
    : "";
  const key = [country, `${country}.${cell("admin1")}`, county].join("\t");
  const group = groups.get(key) ?? [];
  group.push(cellsOf(row));
  groups.set(key, group);
}

const stateLine = (code: string): string => {
  const state = states.get(code);
  if (!state) {
    return "+";
  }
  const names = stateNames.get(state.id);
  const isWhole = WHOLE.includes(code.slice(0, 2));
  const said = LOCALES.map((locale) => {
    const name = names?.get(locale)?.name ?? state.name;
    return isWhole ? name.replace(STATE_WORDS, "") : name;
  });
  return `+${new Set(said).size === 1 ? said[0] : said.join("\t")}`;
};

const lines: string[] = [];
let [lastCountry, lastState] = ["", ""];
for (const [key, group] of [...groups].toSorted(([a], [b]) =>
  a < b ? -1 : 1
)) {
  const [country = "", state = "", county = ""] = key.split("\t");
  if (country !== lastCountry) {
    lines.push(`*${country}`);
  }
  if (state !== lastState) {
    lines.push(stateLine(state));
  }
  lines.push(`-${county}`, ...group.toSorted());
  [lastCountry, lastState] = [country, state];
}

const target = path.join(
  import.meta.dirname,
  "../src/views/places/gazetteer/gazetteer.bin"
);
const packed = Bun.gzipSync(lines.join("\n"), { level: 9 });
await Bun.write(target, packed);
process.stdout.write(`${places.size} places, ${packed.byteLength} bytes\n`);
