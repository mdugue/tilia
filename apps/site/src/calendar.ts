/**
 * Converts a day between the Julian and the Gregorian calendar, in the
 * visitor's browser, for the calculator under "Gregorianischer Kalender" in
 * the lexicon. Both go through the Julian Day Number, the count of days
 * astronomers use.
 */

export type Calendar = "julian" | "gregorian";

export interface CalendarDay {
  day: number;
  month: number;
  year: number;
}

/** The years the calculator answers for; the gap between the two grows by three days in 400 years. */
export const CALENDAR_YEARS = { first: 1000, last: 2500 } as const;

/** The first day of the Gregorian calendar, in Rome. */
const GREGORIAN_START = 2_299_161;

const isLeap = (year: number, calendar: Calendar): boolean =>
  calendar === "julian"
    ? year % 4 === 0
    : (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** Whether the day exists in that calendar, within the years answered for. */
export const isCalendarDay = (
  { day, month, year }: CalendarDay,
  calendar: Calendar
): boolean => {
  const inRange =
    Number.isInteger(year) &&
    year >= CALENDAR_YEARS.first &&
    year <= CALENDAR_YEARS.last &&
    Number.isInteger(month) &&
    month >= 1 &&
    month <= 12 &&
    Number.isInteger(day);
  if (!inRange) {
    return false;
  }
  const leapDay = month === 2 && isLeap(year, calendar) ? 1 : 0;
  return day >= 1 && day <= (MONTH_DAYS[month - 1] ?? 0) + leapDay;
};

/** The Julian Day Number of a day. */
export const dayNumber = (
  { day, month, year }: CalendarDay,
  calendar: Calendar
): number => {
  const shift = Math.floor((14 - month) / 12);
  const y = year + 4800 - shift;
  const m = month + 12 * shift - 3;
  const days =
    day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4);
  return calendar === "julian"
    ? days - 32_083
    : days - Math.floor(y / 100) + Math.floor(y / 400) - 32_045;
};

/** The day a Julian Day Number falls on in a calendar. */
export const dayFromNumber = (
  number: number,
  calendar: Calendar
): CalendarDay => {
  let centuries = 0;
  let rest = number + 32_082;
  if (calendar === "gregorian") {
    const a = number + 32_044;
    centuries = Math.floor((4 * a + 3) / 146_097);
    rest = a - Math.floor((146_097 * centuries) / 4);
  }
  const years = Math.floor((4 * rest + 3) / 1461);
  const days = rest - Math.floor((1461 * years) / 4);
  const m = Math.floor((5 * days + 2) / 153);
  return {
    day: days - Math.floor((153 * m + 2) / 5) + 1,
    month: m + 3 - 12 * Math.floor(m / 10),
    year: 100 * centuries + years - 4800 + Math.floor(m / 10),
  };
};

/** The texts the answer is made of, as the lexicon carries them. */
export interface CalendarTexts {
  /** Before 15 October 1582, when no country had the Gregorian calendar yet. */
  before: string;
  /** `{days}` apart, on a `{weekday}`. */
  gap: string;
  /** `{date}` in the Gregorian calendar is `{other}` in the Julian one. */
  fromGregorian: string;
  /** `{date}` in the Julian calendar is `{other}` in the Gregorian one. */
  fromJulian: string;
  invalid: string;
}

const fill = (template: string, values: Record<string, string>): string =>
  template.replaceAll(
    /\{(?<key>\w+)\}/gu,
    (whole, key: string) => values[key] ?? whole
  );

/** English dates on the site are written "3 February 1700". */
export const dateLocale = (locale: string): string => {
  if (locale === "en") {
    return "en-GB";
  }
  return locale === "pt" ? "pt-BR" : locale;
};

/**
 * A day written out, "3. Februar 1700", kept on one line. The numbers need
 * not exist in the Gregorian calendar.
 */
export const writtenDay = (
  { day, month, year }: CalendarDay,
  locale: string
): string => {
  const first = new Date(0);
  first.setUTCFullYear(year, month - 1, 1);
  return new Intl.DateTimeFormat(dateLocale(locale), {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  })
    .formatToParts(first)
    .map((part) => (part.type === "day" ? String(day) : part.value))
    .join("")
    .replaceAll(" ", "\u00A0");
};

/** The name of the weekday of a Julian Day Number. */
const weekday = (number: number, locale: string): string => {
  // 4 January 1970 was a Sunday, and so is every Julian Day Number n with (n + 1) % 7 === 0.
  const sunday = new Date(Date.UTC(1970, 0, 4));
  sunday.setUTCDate(4 + ((number + 1) % 7));
  return new Intl.DateTimeFormat(locale, {
    timeZone: "UTC",
    weekday: "long",
  }).format(sunday);
};

/** The two sentences the calculator shows for a day. */
export const calendarAnswer = (
  day: CalendarDay,
  from: Calendar,
  texts: CalendarTexts,
  locale: string
): readonly string[] => {
  if (!isCalendarDay(day, from)) {
    return [texts.invalid];
  }
  const number = dayNumber(day, from);
  const to: Calendar = from === "julian" ? "gregorian" : "julian";
  const other = dayFromNumber(number, to);
  // How far apart the two dates are written, counted in one calendar.
  const [julian, gregorian] = from === "julian" ? [day, other] : [other, day];
  const gap = dayNumber(gregorian, "julian") - dayNumber(julian, "julian");
  const result = fill(
    from === "julian" ? texts.fromJulian : texts.fromGregorian,
    {
      date: writtenDay(day, locale),
      other: writtenDay(other, locale),
    }
  );
  const facts = fill(texts.gap, {
    days: String(gap),
    weekday: weekday(number, locale),
  });
  return [
    result,
    number < GREGORIAN_START ? `${facts} ${texts.before}` : facts,
  ];
};
