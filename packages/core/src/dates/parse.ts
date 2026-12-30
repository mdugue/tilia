import { toJdn } from "./jdn";
import { foldText } from "./months";
import { parsePoint } from "./parse-point";
import type { Reading } from "./parse-point";
import type {
  DateBody,
  DateLocale,
  DatePoint,
  DateQualifier,
  HistoricalDate,
} from "./types";

type HeadParser = (
  tokens: readonly string[],
  reading: Reading
) => DateBody | null;

const DEFAULT_LOCALE: DateLocale = "de";
const WHITESPACE = /\s+/u;
const DASH = /[-–—]/u;
const TRAILING_PUNCTUATION = /[.,;]+$/u;
const TYPOGRAPHIC_APOSTROPHE = /[’ʼ]/gu;
/** "1er mars" and "1.º de marzo": the first of a month, written out. */
const FIRST_OF_MONTH = /(?<![\d.])1(?:er|\.?[º°])(?=\s)/gu;

/** Parenthesized calendar markers (folded), e.g. "12. März 1743 (jul.)". */
const PAREN_MARKERS: readonly (readonly [string, string])[] = [
  ["(jul.)", "@julian"],
  ["(jul)", "@julian"],
  ["(julian)", "@julian"],
  ["(julianisch)", "@julian"],
  ["(greg.)", "@gregorian"],
  ["(greg)", "@gregorian"],
  ["(gregorian)", "@gregorian"],
  ["(gregorianisch)", "@gregorian"],
  ["(hebr.)", "@hebrew"],
  ["(hebrew)", "@hebrew"],
  ["(hebraisch)", "@hebrew"],
  ["(franz. rep.)", "@french"],
  ["(frz. rep.)", "@french"],
  ["(french rep.)", "@french"],
  ["(franz.)", "@french"],
  ["(french)", "@french"],
  ["(rep. fr.)", "@french"],
  ["(rep. franc.)", "@french"],
  ["(rep.)", "@french"],
  ["(juliano)", "@julian"],
  ["(julien)", "@julian"],
  ["(gregoriano)", "@gregorian"],
  ["(gregorien)", "@gregorian"],
  ["(hebreo)", "@hebrew"],
  ["(hebreu)", "@hebrew"],
  ["(hebraico)", "@hebrew"],
];

/**
 * Multi-word or punctuated spellings that become one token. Order matters:
 * longer spellings come before the ones they contain.
 */
const REPLACEMENTS: readonly (readonly [string, string])[] = [
  ...PAREN_MARKERS,
  ["@#djulian@", "@julian"],
  ["@#dgregorian@", "@gregorian"],
  ["@#dhebrew@", "@hebrew"],
  ["@#dfrench r@", "@french"],
  ["@#dfrenchr@", "@french"],
  ["jours complementaires", "comp"],
  ["jour complementaire", "comp"],
  ["adar ii", "adar_ii"],
  ["adar sheni", "adar_ii"],
  ["adar i", "adar"],
  ["jusqu'au", "jusque"],
  ["jusqu'en", "jusque"],
  ["jusqu'a", "jusque"],
  ["a partir du", "depuis"],
  ["a partir de", "depuis"],
  ["d'", "de"],
  ["por volta de", "~"],
  ["cerca de", "~"],
  ["alrededor de", "~"],
  ["av. j.-c.", "@bce"],
  ["av. j.c.", "@bce"],
  ["av. jc", "@bce"],
  ["apr. j.-c.", "@ce"],
  ["ap. j.-c.", "@ce"],
  ["a. de c.", "@bce"],
  ["d. de c.", "@ce"],
  ["a. c.", "@bce"],
  ["a.c.", "@bce"],
  ["d. c.", "@ce"],
  ["d.c.", "@ce"],
  ["v. u. z.", "@bce"],
  ["v. chr.", "@bce"],
  ["v.chr.", "@bce"],
  ["v. chr", "@bce"],
  ["v.chr", "@bce"],
  ["b.c.e.", "@bce"],
  ["b.c.", "@bce"],
  ["n. chr.", "@ce"],
  ["n.chr.", "@ce"],
  ["n. chr", "@ce"],
  ["n.chr", "@ce"],
  ["a.d.", "@ce"],
  ["c.e.", "@ce"],
  ["~", "~"],
  ["≈", "~"],
  ["<", "<"],
  [">", ">"],
];

const QUALIFIER_WORDS: readonly (readonly [DateQualifier, string[]])[] = [
  [
    "ABOUT",
    [
      "abt",
      "about",
      "around",
      "approx",
      "circa",
      "ca",
      "c",
      "um",
      "etwa",
      "ungefahr",
      "hacia",
      "aprox",
      "vers",
      "env",
      "environ",
      "~",
    ],
  ],
  [
    "CALCULATED",
    [
      "cal",
      "calc",
      "calculated",
      "errechnet",
      "berechnet",
      "err",
      "ber",
      "calculado",
      "calculada",
      "calcule",
      "calculee",
    ],
  ],
  [
    "ESTIMATED",
    [
      "est",
      "estimated",
      "geschatzt",
      "gesch",
      "estimado",
      "estimada",
      "estime",
      "estimee",
    ],
  ],
];

const BETWEEN_WORDS = ["bet", "btw", "between", "zwischen", "zw", "entre"];
const AND_WORDS = new Set(["and", "und", "u", "&", "y", "e", "et"]);
const FROM_WORDS = [
  "from",
  "von",
  "vom",
  "ab",
  "seit",
  "since",
  "de",
  "del",
  "du",
  "desde",
  "depuis",
];
/** Words that open a date with only an end. */
const UNTIL_WORDS = ["to", "bis", "until", "till", "hasta", "jusque", "ate"];
/** Between the two ends of a period: "de 1800 a 1810", "du … au …". */
const TO_WORD_SET = new Set([...UNTIL_WORDS, "a", "al", "au"]);
const BEFORE_WORDS = ["bef", "before", "vor", "<", "antes", "avant"];
const AFTER_WORDS = [
  "aft",
  "after",
  "nach",
  ">",
  "despues",
  "depois",
  "apos",
  "apres",
];
/** GEDCOM 5.5.1 "interpreted" dates; the phrase carries the original. */
const INTERPRETED_WORDS = ["int", "interpreted"];

const tokenize = (text: string): string[] =>
  text
    .split(WHITESPACE)
    .map((token) => token.replace(TRAILING_PUNCTUATION, ""))
    .filter((token) => token !== "");

/** Folds the date text and isolates markers, epochs and symbols as tokens. */
const normalize = (text: string): string => {
  let normalized = foldText(text)
    .replaceAll(TYPOGRAPHIC_APOSTROPHE, "'")
    .replaceAll(FIRST_OF_MONTH, "1");
  for (const [spelling, token] of REPLACEMENTS) {
    normalized = normalized.replaceAll(spelling, ` ${token} `);
  }
  return normalized;
};

/** A dash range "1800-1810"; reversed ranges are not dates. */
const parseDashRange = (
  tokens: readonly string[],
  reading: Reading
): { from: DatePoint; to: DatePoint } | null => {
  const parts = tokens.join(" ").split(DASH);
  for (const index of parts.keys()) {
    const from = parsePoint(tokenize(parts.slice(0, index).join("-")), reading);
    const to = parsePoint(tokenize(parts.slice(index).join("-")), reading);
    if (from && to && toJdn(from).min <= toJdn(to).max) {
      return { from, to };
    }
  }
  return null;
};

const parsePair = (
  tokens: readonly string[],
  separators: Set<string>,
  reading: Reading
): { from: DatePoint; to: DatePoint } | null => {
  const separator = tokens.findIndex((token) => separators.has(token));
  if (separator === -1) {
    return null;
  }
  const from = parsePoint(tokens.slice(0, separator), reading);
  const to = parsePoint(tokens.slice(separator + 1), reading);
  return from && to ? { from, to } : null;
};

const parseBetween: HeadParser = (tokens, reading) => {
  const pair =
    parsePair(tokens, AND_WORDS, reading) ?? parseDashRange(tokens, reading);
  return pair && { ...pair, kind: "between" };
};

const parseFrom: HeadParser = (tokens, reading) => {
  const pair =
    parsePair(tokens, TO_WORD_SET, reading) ?? parseDashRange(tokens, reading);
  if (pair) {
    return { ...pair, kind: "period" };
  }
  const from = parsePoint(tokens, reading);
  return from && { from, kind: "period" };
};

const parseTo: HeadParser = (tokens, reading) => {
  const to = parsePoint(tokens, reading);
  return to && { kind: "period", to };
};

const bounded =
  (kind: "before" | "after"): HeadParser =>
  (tokens, reading) => {
    const date = parsePoint(tokens, reading);
    return date && { date, kind };
  };

const qualified =
  (qualifier: DateQualifier): HeadParser =>
  (tokens, reading) => {
    const date = parsePoint(tokens, reading);
    return date && { date, kind: "point", qualifier };
  };

const HEAD_PARSERS = new Map<string, HeadParser>();

const registerHeads = (words: readonly string[], parser: HeadParser): void => {
  for (const word of words) {
    HEAD_PARSERS.set(word, parser);
  }
};

registerHeads(BETWEEN_WORDS, parseBetween);
registerHeads(FROM_WORDS, parseFrom);
registerHeads(UNTIL_WORDS, parseTo);
registerHeads(BEFORE_WORDS, bounded("before"));
registerHeads(AFTER_WORDS, bounded("after"));
registerHeads(INTERPRETED_WORDS, qualified("EXACT"));
for (const [qualifier, words] of QUALIFIER_WORDS) {
  registerHeads(words, qualified(qualifier));
}

/** A date without a leading keyword: a point, "X bis Y" or "X-Y". */
const parseBare: HeadParser = (tokens, reading) => {
  const date = parsePoint(tokens, reading);
  if (date) {
    return { date, kind: "point", qualifier: "EXACT" };
  }
  const period = parsePair(tokens, TO_WORD_SET, reading);
  if (period) {
    return { ...period, kind: "period" };
  }
  const range = parseDashRange(tokens, reading);
  return range && { ...range, kind: "between" };
};

const parseBody = (body: string, reading: Reading): DateBody | null => {
  const tokens = tokenize(normalize(body));
  const [head = "", ...rest] = tokens;
  const parser = HEAD_PARSERS.get(head);
  return parser ? parser(rest, reading) : parseBare(tokens, reading);
};

/**
 * Index of the "(" that opens the trailing phrase: the first one that is
 * not a calendar marker such as "(jul.)". -1 when there is no phrase.
 */
const findPhraseStart = (text: string): number => {
  let open = text.indexOf("(");
  while (open !== -1) {
    const rest = foldText(text.slice(open));
    const marker = PAREN_MARKERS.find(([spelling]) =>
      rest.startsWith(spelling)
    );
    if (!marker) {
      return open;
    }
    open = text.indexOf("(", open + marker[0].length);
  }
  return -1;
};

/**
 * Parses free text in German, English, Spanish, French or Portuguese, or a
 * GEDCOM 5.5.1 / 7.0 date value, whatever the locale. The locale (default
 * "de") only decides the order of all-numeric dates: "03/04/1850" is 4 March
 * for "en" and 3 April everywhere else; dotted dates are always
 * day.month.year.
 *
 * A trailing "(...)" is kept as the phrase, "(jul.)" and its relatives
 * select the calendar. "INT 1850 (laut Grabstein)" becomes the exact date
 * 1850 with that phrase, which is how GEDCOM 7 models interpreted dates.
 *
 * Returns `null` only for empty input; anything that is not a date becomes
 * a text-only date.
 */
export const parseDate = (
  input: string,
  options?: Partial<Reading>
): HistoricalDate | null => {
  const text = input.trim();
  if (text === "") {
    return null;
  }
  const fallback: HistoricalDate = { kind: "text", text };
  const reading = { ...options, locale: options?.locale ?? DEFAULT_LOCALE };
  const open = findPhraseStart(text);
  if (open === -1) {
    return parseBody(text, reading) ?? fallback;
  }
  if (!text.endsWith(")")) {
    return fallback;
  }
  const phrase = text.slice(open + 1, -1);
  if (open === 0) {
    return { kind: "text", text: phrase };
  }
  const body = parseBody(text.slice(0, open), reading);
  return body ? { ...body, phrase } : fallback;
};

const TRAILING_DOTS = /[.\s]+$/u;
const LEAP_YEAR = "2000";
/** What stands between a day and its year: "12.5.2000", "5. Mai 2000". */
const YEAR_JOINTS = [".", " ", "/"] as const;

/**
 * The day a text names without its year ("12.5.", "5. Mai", "May 5"), else
 * `null`. Such a date is kept as text: neither GEDCOM nor anything that sorts
 * or counts can use it, but whoever types it can be told it was understood.
 */
export const dayWithoutYear = (
  input: string,
  options?: { locale?: DateLocale }
): { day: number; month: number } | null => {
  const text = input.trim().replace(TRAILING_DOTS, "");
  for (const joint of YEAR_JOINTS) {
    const date = parseDate(`${text}${joint}${LEAP_YEAR}`, options);
    if (date?.kind === "point" && date.qualifier === "EXACT") {
      const { calendar, day, month } = date.date;
      if (
        calendar === "GREGORIAN" &&
        day !== undefined &&
        month !== undefined
      ) {
        return { day, month };
      }
    }
  }
  return null;
};
