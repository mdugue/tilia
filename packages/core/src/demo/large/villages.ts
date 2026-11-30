import { jdnOf } from "../kit/dates";
import type { Culture } from "../model";
import type { Confession } from "./names";

/*
 * The settlements the procedural clans live in. German villages start with
 * founder couples in the 1650s; the overseas settlements are only filled by
 * emigrants from the 1830s on.
 */

export interface Village {
  /** Place key of the settlement. */
  key: string;
  church: string;
  /** Regional town the young move to from the 1870s on. */
  city: string;
  confession: Confession;
  culture: Culture;
  /** Founder surnames; hand-authored hooks rely on some of them. */
  surnames: readonly string[];
  /** Surnames of spouses who marry in from elsewhere. */
  outside: readonly string[];
  /** Where emigrants from here settle. */
  destination?: string;
  /** Name of the parish archive that keeps the church books. */
  archive: string;
}

const list = (names: string): string[] => names.split(" ");

export const VILLAGES: readonly Village[] = [
  {
    archive: "Pfarrarchiv Oberlinda",
    church: "olChurch",
    city: "leipzig",
    confession: "lutheran",
    culture: "de",
    destination: "newLinden",
    key: "oberlinda",
    outside: list(
      "Schumann Beyer Pfeifer Thiele Lehmann Vogel Franke Wendt Zimmer Winter Schubert Baumann Kaiser Hahn Seidel"
    ),
    surnames: list("Hartmann Richter Naumann Lange Kunze Fiedler Böhme"),
  },
  {
    archive: "Pfarrarchiv Niederlinda",
    church: "nlDorfkirche",
    city: "chemnitz",
    confession: "lutheran",
    culture: "de",
    destination: "newLinden",
    key: "niederlinda",
    outside: list(
      "Teichmann Zschoche Voigt Thalheim Wünsche Schreiber Graupner Köhler Hänel Kretzschmar"
    ),
    surnames: list("Uhlig Seifert Krause Pohl Lorenz Winkler Töpfer"),
  },
  {
    archive: "Evangelisches Pfarramt Hirschbronn",
    church: "hbChurch",
    city: "stuttgart",
    confession: "lutheran",
    culture: "de",
    destination: "newLinden",
    key: "hirschbronn",
    outside: list(
      "Lang Schmid Kübler Raible Seeger Rentschler Dürr Gauß Bühler Kugler"
    ),
    surnames: list("Keller Schäfer Bauer Wolf Haug Brenner Maier"),
  },
  {
    archive: "Katholisches Pfarramt St. Kastor Rebenheim",
    church: "rbChurch",
    city: "koblenz",
    confession: "catholic",
    culture: "de",
    destination: "picada",
    key: "rebenheim",
    outside: list("Kreuter Lenz Simon Mohr Zenz Pauly Steffens Wirtz Dötsch"),
    surnames: list("Weber Klein Schmitz Becker Hoffmann Jung Thelen"),
  },
  {
    archive: "Pfarrarchiv St. Vitus, Sankt Veit im Moos",
    church: "svChurch",
    city: "muenchen",
    confession: "catholic",
    culture: "de",
    key: "stveit",
    outside: list(
      "Aigner Reiter Hofer Bichler Kirchmair Niedermeier Schwaiger Thaler"
    ),
    surnames: list("Mayr Huber Gruber Obermaier Stadler Lechner Wimmer"),
  },
  {
    archive: "Kirchenbuchamt Güstrow, Pfarre Fischerhagen",
    church: "fhChurch",
    city: "rostock",
    confession: "lutheran",
    culture: "de",
    destination: "newLinden",
    key: "fischerhagen",
    outside: list(
      "Lüth Behrens Dahl Hagemeister Wulff Jürß Voß Vogt Schwarz Ahrens"
    ),
    surnames: list("Müller Krüger Fischer Brandt Peters Möller Schröder"),
  },
  {
    archive: "St. John's Lutheran Church, New Linden, Wisconsin",
    church: "nlChurch",
    city: "milwaukee",
    confession: "lutheran",
    culture: "us",
    key: "newLinden",
    outside: list(
      "Schmidt Zimmermann Koch Braun Schultz Wagner Johnson Olson Baker Thompson Murphy"
    ),
    surnames: [],
  },
  {
    archive: "Comunidade Evangélica de Picada Nova Linda",
    church: "pcChurch",
    city: "portoAlegre",
    confession: "lutheran",
    culture: "br",
    key: "picada",
    outside: list("Schneider Dreher Kunz Silva Santos Oliveira Pereira Ritter"),
    surnames: [],
  },
];

const BY_KEY: ReadonlyMap<string, Village> = new Map(
  VILLAGES.map((village) => [village.key, village])
);

/** Regional towns map back to the village whose clans moved there. */
const BY_CITY: ReadonlyMap<string, Village> = new Map(
  VILLAGES.map((village) => [village.city, village])
);

export const villageOf = (key: string): Village => {
  const village = BY_KEY.get(key) ?? BY_CITY.get(key);
  if (!village) {
    throw new Error(`Demo data refers to unknown village "${key}"`);
  }
  return village;
};

export const findVillage = (key: string): Village | undefined =>
  BY_KEY.get(key) ?? BY_CITY.get(key);

/**
 * Protestant German territories kept the Julian calendar until
 * 18 February 1700 and continued with 1 March 1700 (Gregorian).
 */
export const GREGORIAN_SWITCH_JDN = jdnOf(1700, 3, 1);

/** Whether a register entry of this day was written in the Julian calendar. */
export const usesJulian = (village: Village, jdn: number): boolean =>
  village.culture === "de" &&
  village.confession === "lutheran" &&
  jdn < GREGORIAN_SWITCH_JDN;
