import type { Calendar } from "./types";

const COMBINING_MARKS = /\p{M}+/gu;

/** Lower-case without diacritics: the key form of all parser tables. */
export const foldText = (text: string): string =>
  text.toLowerCase().normalize("NFD").replaceAll(COMBINING_MARKS, "");

const CIVIL_CODES = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

const FRENCH_CODES = [
  "VEND",
  "BRUM",
  "FRIM",
  "NIVO",
  "PLUV",
  "VENT",
  "GERM",
  "FLOR",
  "PRAI",
  "MESS",
  "THER",
  "FRUC",
  "COMP",
] as const;

const HEBREW_CODES = [
  "TSH",
  "CSH",
  "KSL",
  "TVT",
  "SHV",
  "ADR",
  "ADS",
  "NSN",
  "IYR",
  "SVN",
  "TMZ",
  "AAV",
  "ELL",
] as const;

/** GEDCOM month codes, indexed by month - 1. */
const MONTH_CODES: Record<Calendar, readonly string[]> = {
  FRENCH_REPUBLICAN: FRENCH_CODES,
  GREGORIAN: CIVIL_CODES,
  HEBREW: HEBREW_CODES,
  JULIAN: CIVIL_CODES,
};

export const CIVIL_NAMES_DE: readonly string[] = [
  "Januar",
  "Februar",
  "März",
  "April",
  "Mai",
  "Juni",
  "Juli",
  "August",
  "September",
  "Oktober",
  "November",
  "Dezember",
];

export const CIVIL_NAMES_EN: readonly string[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const CIVIL_SHORT_NAMES_EN: readonly string[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const CIVIL_NAMES_ES: readonly string[] = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export const CIVIL_SHORT_NAMES_ES: readonly string[] = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sept",
  "oct",
  "nov",
  "dic",
];

export const CIVIL_NAMES_FR: readonly string[] = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

export const CIVIL_SHORT_NAMES_FR: readonly string[] = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

export const CIVIL_NAMES_PT: readonly string[] = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

export const CIVIL_SHORT_NAMES_PT: readonly string[] = [
  "jan.",
  "fev.",
  "mar.",
  "abr.",
  "mai.",
  "jun.",
  "jul.",
  "ago.",
  "set.",
  "out.",
  "nov.",
  "dez.",
];

export const FRENCH_NAMES: readonly string[] = [
  "Vendémiaire",
  "Brumaire",
  "Frimaire",
  "Nivôse",
  "Pluviôse",
  "Ventôse",
  "Germinal",
  "Floréal",
  "Prairial",
  "Messidor",
  "Thermidor",
  "Fructidor",
  "Sansculottides",
];

export const HEBREW_NAMES: readonly string[] = [
  "Tishrei",
  "Cheshvan",
  "Kislev",
  "Tevet",
  "Shevat",
  "Adar",
  "Adar II",
  "Nisan",
  "Iyar",
  "Sivan",
  "Tammuz",
  "Av",
  "Elul",
];

/** Further spellings the parser accepts, in folded form. */
const CIVIL_ALIASES: readonly (readonly [string, number])[] = [
  ["janner", 1],
  ["jaenner", 1],
  ["feber", 2],
  ["mrz", 3],
  ["maerz", 3],
  ["sept", 9],
  ["okt", 10],
  ["dez", 12],
  ["setiembre", 9],
  ["sep", 9],
];

const FRENCH_ALIASES: readonly (readonly [string, number])[] = [
  ["sansculottide", 13],
  ["complementaires", 13],
  ["complementaire", 13],
];

const HEBREW_ALIASES: readonly (readonly [string, number])[] = [
  ["tishri", 1],
  ["heshvan", 2],
  ["marcheshvan", 2],
  ["teveth", 4],
  ["shvat", 5],
  ["adar_ii", 7],
  ["veadar", 7],
  ["nissan", 8],
  ["iyyar", 9],
  ["tamuz", 11],
];

const TRAILING_DOT = /\.$/u;

/** Folded names without the dot of an abbreviation ("janv." => "janv"). */
const buildLookup = (
  nameLists: readonly (readonly string[])[],
  aliases: readonly (readonly [string, number])[]
): Map<string, number> => {
  const lookup = new Map<string, number>(aliases);
  for (const names of nameLists) {
    for (const [index, name] of names.entries()) {
      lookup.set(foldText(name).replace(TRAILING_DOT, ""), index + 1);
    }
  }
  return lookup;
};

const CIVIL_LOOKUP = buildLookup(
  [
    CIVIL_CODES,
    CIVIL_NAMES_DE,
    CIVIL_NAMES_EN,
    CIVIL_NAMES_ES,
    CIVIL_SHORT_NAMES_ES,
    CIVIL_NAMES_FR,
    CIVIL_SHORT_NAMES_FR,
    CIVIL_NAMES_PT,
    CIVIL_SHORT_NAMES_PT,
  ],
  CIVIL_ALIASES
);

const MONTH_LOOKUPS: Record<Calendar, Map<string, number>> = {
  FRENCH_REPUBLICAN: buildLookup([FRENCH_CODES, FRENCH_NAMES], FRENCH_ALIASES),
  GREGORIAN: CIVIL_LOOKUP,
  HEBREW: buildLookup([HEBREW_CODES, HEBREW_NAMES], HEBREW_ALIASES),
  JULIAN: CIVIL_LOOKUP,
};

/** Calendars a month name can imply when none is given, in lookup order. */
const IMPLICIT_CALENDARS: readonly Calendar[] = [
  "GREGORIAN",
  "FRENCH_REPUBLICAN",
  "HEBREW",
];

export const monthCode = (
  calendar: Calendar,
  month: number | undefined
): string | undefined =>
  month === undefined ? undefined : MONTH_CODES[calendar][month - 1];

export const monthFromCode = (
  calendar: Calendar,
  code: string
): number | undefined => {
  const index = MONTH_CODES[calendar].indexOf(code);
  return index === -1 ? undefined : index + 1;
};

export const monthCount = (calendar: Calendar): number =>
  MONTH_CODES[calendar].length;

/**
 * Resolves a folded month name or GEDCOM code. Without an explicit calendar
 * the name decides: "vendemiaire" implies the French Republican calendar.
 */
export const lookupMonth = (
  name: string,
  calendar: Calendar | undefined
): { calendar: Calendar; month: number } | null => {
  const candidates = calendar === undefined ? IMPLICIT_CALENDARS : [calendar];
  for (const candidate of candidates) {
    const month = MONTH_LOOKUPS[candidate].get(name);
    if (month !== undefined) {
      return { calendar: candidate, month };
    }
  }
  return null;
};
