import { gregorianSystem, julianSystem } from "./calendar-civil";
import { floorMod } from "./calendar-system";
import { foldText } from "./months";
import type { DatePoint } from "./types";

/**
 * Church books often date a baptism or burial by the church year: "Dominica
 * Laetare 1743", "Montag nach Martini", "3. Sonntag nach Trinitatis". This
 * module turns such a phrase into a calendar day, in the calendar the parish
 * used (Julian before the reform, Gregorian after it).
 */
export type FeastCalendar = "GREGORIAN" | "JULIAN";

interface Feast {
  /** The name shown back to the user. */
  name: string;
  /** Spellings found in church books, folded (see `foldText`). */
  names: readonly string[];
  /** Days from Easter Sunday, for a movable feast. */
  easter?: number;
  /** Month and day, for a fixed feast. */
  fixed?: readonly [number, number];
}

const movable = (name: string, easter: number, ...names: string[]): Feast => ({
  easter,
  name,
  names: [foldText(name), ...names.map(foldText)],
});

const fixed = (
  name: string,
  month: number,
  day: number,
  ...names: string[]
): Feast => ({
  fixed: [month, day],
  name,
  names: [foldText(name), ...names.map(foldText)],
});

const FEASTS: readonly Feast[] = [
  movable("Septuagesimae", -63, "septuagesima"),
  movable("Sexagesimae", -56, "sexagesima"),
  movable("Estomihi", -49, "quinquagesima", "esto mihi"),
  movable("Aschermittwoch", -46, "dies cinerum", "cinerum"),
  movable("Invocavit", -42, "invocabit", "quadragesima"),
  movable("Reminiscere", -35),
  movable("Oculi", -28),
  movable("Laetare", -21, "letare", "lätare"),
  movable("Judica", -14, "iudica"),
  movable("Palmarum", -7, "palmsonntag", "dominica palmarum"),
  movable("Gründonnerstag", -3, "coena domini", "cena domini"),
  movable("Karfreitag", -2, "charfreitag", "parasceve"),
  movable("Ostersonntag", 0, "ostern", "pascha", "paschae", "osterfest"),
  movable("Ostermontag", 1),
  movable("Quasimodogeniti", 7, "quasimodo", "weißer sonntag"),
  movable("Misericordias Domini", 14, "misericordia", "misericordias"),
  movable("Jubilate", 21, "jubilate deo"),
  movable("Kantate", 28, "cantate"),
  movable("Rogate", 35),
  movable(
    "Christi Himmelfahrt",
    39,
    "himmelfahrt",
    "ascensio domini",
    "ascensionis"
  ),
  movable("Exaudi", 42),
  movable("Pfingstsonntag", 49, "pfingsten", "pentecostes", "pentecoste"),
  movable("Pfingstmontag", 50),
  movable(
    "Trinitatis",
    56,
    "trinitas",
    "dreifaltigkeit",
    "sanctissimae trinitatis"
  ),
  movable("Fronleichnam", 60, "corporis christi"),
  fixed("Neujahr", 1, 1, "circumcisio domini", "beschneidung christi"),
  fixed(
    "Epiphanias",
    1,
    6,
    "epiphania",
    "heilige drei könige",
    "dreikönig",
    "dreikönigstag"
  ),
  fixed(
    "Mariä Lichtmess",
    2,
    2,
    "lichtmess",
    "lichtmeß",
    "purificatio mariae",
    "purificationis"
  ),
  fixed("Matthias", 2, 24, "matthiae"),
  fixed("Mariä Verkündigung", 3, 25, "annuntiatio mariae", "annuntiationis"),
  fixed("Georgi", 4, 23, "georg", "georgii"),
  fixed("Philippi und Jakobi", 5, 1, "walpurgis", "philippi et jacobi"),
  fixed(
    "Johannis",
    6,
    24,
    "johanni",
    "johannistag",
    "joannis baptistae",
    "johannes der täufer"
  ),
  fixed("Peter und Paul", 6, 29, "petri et pauli", "peter und paul"),
  fixed("Mariä Heimsuchung", 7, 2, "visitatio mariae", "visitationis"),
  fixed("Jakobi", 7, 25, "jacobi", "jakob"),
  fixed("Laurentius", 8, 10, "laurentii", "lorenz"),
  fixed("Mariä Himmelfahrt", 8, 15, "assumptio mariae", "assumptionis"),
  fixed("Bartholomäi", 8, 24, "bartholomaei", "bartholomäus"),
  fixed("Mariä Geburt", 9, 8, "nativitas mariae", "nativitatis mariae"),
  fixed("Michaelis", 9, 29, "michael", "michaelistag", "michaelis archangeli"),
  fixed("Gallus", 10, 16, "galli"),
  fixed("Simon und Judä", 10, 28, "simonis et judae", "simon und juda"),
  fixed("Allerheiligen", 11, 1, "omnium sanctorum"),
  fixed("Allerseelen", 11, 2, "omnium animarum"),
  fixed("Martini", 11, 11, "martinstag", "martin", "sancti martini"),
  fixed("Katharina", 11, 25, "katharinae", "catharinae"),
  fixed("Andreas", 11, 30, "andreae"),
  fixed("Nikolaus", 12, 6, "nicolai", "nikolai"),
  fixed("Mariä Empfängnis", 12, 8, "conceptio mariae", "conceptionis"),
  fixed("Thomas", 12, 21, "thomae"),
  fixed(
    "Weihnachten",
    12,
    25,
    "christtag",
    "nativitas domini",
    "nativitatis domini"
  ),
  fixed("Stephanstag", 12, 26, "stephani"),
  fixed("Johannes Evangelist", 12, 27, "joannis evangelistae"),
  fixed("Unschuldige Kinder", 12, 28, "innocentium", "kindleinstag"),
  fixed("Silvester", 12, 31, "sylvester", "silvestri"),
];

/** Feasts after which Sundays are counted ("3. Sonntag nach Trinitatis"). */
const COUNTED_FROM = new Set(["Trinitatis", "Epiphanias", "Ostersonntag"]);

const WEEKDAYS: readonly (readonly string[])[] = [
  ["sonntag", "dominica", "sonntags"],
  ["montag", "feria secunda", "montags"],
  ["dienstag", "feria tertia", "dienstags"],
  ["mittwoch", "feria quarta", "mittwochs"],
  ["donnerstag", "feria quinta", "donnerstags"],
  ["freitag", "feria sexta", "freitags"],
  ["samstag", "sonnabend", "sabbato", "samstags", "sonnabends"],
];

const WEEKDAY_NAMES = [
  "Sonntag",
  "Montag",
  "Dienstag",
  "Mittwoch",
  "Donnerstag",
  "Freitag",
  "Samstag",
] as const;

const systemOf = (calendar: FeastCalendar) =>
  calendar === "GREGORIAN" ? gregorianSystem : julianSystem;

/** Easter Sunday as month and day of the given calendar. */
export const easterSunday = (
  year: number,
  calendar: FeastCalendar
): { month: number; day: number } => {
  if (calendar === "JULIAN") {
    // Meeus, Astronomical Algorithms, ch. 8 (Julian computus).
    const a = year % 4;
    const b = year % 7;
    const c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31);
    const day = ((d + e + 114) % 31) + 1;
    return { day, month };
  }
  // Anonymous Gregorian algorithm (Meeus/Jones/Butcher).
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { day, month };
};

const feastJdn = (
  feast: Feast,
  year: number,
  calendar: FeastCalendar
): number => {
  const system = systemOf(calendar);
  if (feast.fixed) {
    return system.toJdn(year, feast.fixed[0], feast.fixed[1]);
  }
  const easter = easterSunday(year, calendar);
  return system.toJdn(year, easter.month, easter.day) + (feast.easter ?? 0);
};

/** 0 = Sunday … 6 = Saturday. */
const weekdayOf = (jdn: number): number => floorMod(jdn + 1, 7);

const YEAR = /\b(?<year>1[0-9]{3}|20[0-9]{2})\b/u;
const COUNT = /^(?<count>\d{1,2})\.?\s*/u;
const BEFORE = /^(?:vor|ante)\s+/u;
const AFTER = /^(?:nach|post|p\.)\s+/u;
const FILLER =
  /\b(?:am|dom\.|domin\.|fest|festo|festum|in|tag|des|der|die|den|s\.|st\.|sankt|sanct\.)\b/gu;
const SPACES = /\s+/gu;
const DOT = /\.$/u;

const findFeast = (text: string): Feast | null => {
  const key = text
    .replaceAll(FILLER, " ")
    .replaceAll(SPACES, " ")
    .trim()
    .replace(DOT, "");
  if (!key) {
    return null;
  }
  for (const feast of FEASTS) {
    if (feast.names.includes(key)) {
      return feast;
    }
  }
  // A longer phrase that ends with a known name ("dominica laetare").
  for (const feast of FEASTS) {
    if (feast.names.some((name) => key.endsWith(` ${name}`))) {
      return feast;
    }
  }
  return null;
};

const takeWeekday = (
  text: string
): { weekday: number; rest: string } | null => {
  for (const [index, names] of WEEKDAYS.entries()) {
    for (const name of names) {
      if (text.startsWith(`${name} `)) {
        return { rest: text.slice(name.length + 1).trim(), weekday: index };
      }
    }
  }
  return null;
};

export interface FeastReading {
  date: DatePoint;
  /** How the day was found, e.g. "Laetare 1743 (3 Wochen vor Ostern)". */
  explanation: string;
  /** The weekday of the result, in German. */
  weekday: string;
}

const result = (
  jdn: number,
  calendar: FeastCalendar,
  explanation: string
): FeastReading => {
  const day = systemOf(calendar).fromJdn(jdn);
  return {
    date: { calendar, day: day.day, month: day.month, year: day.year },
    explanation,
    weekday: WEEKDAY_NAMES[weekdayOf(jdn)] ?? "",
  };
};

const describe = (feast: Feast): string => {
  if (feast.fixed) {
    return `${feast.name}, ${feast.fixed[1]}.${feast.fixed[0]}.`;
  }
  const offset = feast.easter ?? 0;
  if (offset === 0) {
    return feast.name;
  }
  const weeks = Math.abs(offset) % 7 === 0 ? Math.abs(offset) / 7 : null;
  const side = offset < 0 ? "vor" : "nach";
  const distance = weeks
    ? `${weeks} ${weeks === 1 ? "Woche" : "Wochen"}`
    : `${Math.abs(offset)} Tage`;
  return `${feast.name}, ${distance} ${side} Ostern`;
};

/** A weekday before or after a feast, or the feast's own day. */
const readRelative = (
  weekday: NonNullable<ReturnType<typeof takeWeekday>>,
  {
    calendar,
    count,
    year,
  }: { calendar: FeastCalendar; count: number | null; year: number }
): FeastReading | null => {
  const direction = BEFORE.test(weekday.rest) ? -1 : 1;
  const relative = direction < 0 || AFTER.test(weekday.rest);
  const rest = weekday.rest.replace(BEFORE, "").replace(AFTER, "");
  const feast = findFeast(rest);
  if (!feast) {
    return null;
  }
  if (!relative) {
    // "Dominica Laetare", "Sonntag Trinitatis": the feast's own day.
    return result(feastJdn(feast, year, calendar), calendar, describe(feast));
  }
  const base = feastJdn(feast, year, calendar);
  const shift =
    floorMod(direction * (weekday.weekday - weekdayOf(base)), 7) || 7;
  const steps = count && COUNTED_FROM.has(feast.name) ? count : 1;
  const jdn = base + direction * (shift + 7 * (steps - 1));
  const label = WEEKDAY_NAMES[weekday.weekday] ?? "";
  const prefix = count ? `${count}. ${label}` : label;
  return result(
    jdn,
    calendar,
    `${prefix} ${direction < 0 ? "vor" : "nach"} ${describe(feast)}`
  );
};

/**
 * Reads a church-year date ("Dominica Laetare 1743", "Montag nach Martini
 * 1801", "3. Sonntag nach Trinitatis 1760"). The year may be part of the text
 * or given apart. Returns null when no feast is recognised.
 */
export const readFeastDate = (
  input: string,
  calendar: FeastCalendar,
  fallbackYear?: number
): FeastReading | null => {
  const folded = foldText(input)
    .replaceAll(",", " ")
    .replaceAll(SPACES, " ")
    .trim();
  const yearMatch = YEAR.exec(folded);
  const year = yearMatch?.groups?.year
    ? Number(yearMatch.groups.year)
    : fallbackYear;
  if (!year) {
    return null;
  }
  let text = folded.replace(YEAR, "").replaceAll(SPACES, " ").trim();
  const countMatch = COUNT.exec(text);
  const count = countMatch?.groups?.count
    ? Number(countMatch.groups.count)
    : null;
  if (countMatch) {
    text = text.slice(countMatch[0].length);
  }
  const weekday = takeWeekday(text);
  if (weekday) {
    return readRelative(weekday, { calendar, count, year });
  }
  const feast = findFeast(text);
  if (!feast) {
    return null;
  }
  return result(feastJdn(feast, year, calendar), calendar, describe(feast));
};

/**
 * The calendar a German parish most likely used in a year: Catholic
 * territories switched in 1583/84, Protestant ones in 1700. Between the two
 * it depends on the parish; null says so.
 */
export const likelyCalendar = (year: number): FeastCalendar | null => {
  if (year < 1583) {
    return "JULIAN";
  }
  if (year >= 1700) {
    return "GREGORIAN";
  }
  return null;
};
