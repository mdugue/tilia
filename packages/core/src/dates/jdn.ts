import { gregorianSystem, julianSystem } from "./calendar-civil";
import { frenchSystem } from "./calendar-french";
import { hebrewSystem } from "./calendar-hebrew";
import type { CalendarSystem } from "./calendar-system";
import type { Calendar, DatePoint, JdnRange } from "./types";

const SYSTEMS: Record<Calendar, CalendarSystem> = {
  FRENCH_REPUBLICAN: frenchSystem,
  GREGORIAN: gregorianSystem,
  HEBREW: hebrewSystem,
  JULIAN: julianSystem,
};

/** Astronomical year of a point: 1 BCE is 0. A dual year wins. */
const astronomicalYear = (point: DatePoint): number => {
  const year = point.dualYear ?? point.year;
  return point.bce ? 1 - year : year;
};

const isValidMonth = (
  system: CalendarSystem,
  month: number | undefined
): month is number =>
  month !== undefined &&
  Number.isInteger(month) &&
  month >= 1 &&
  month <= system.monthCount;

/**
 * Julian Day Numbers covered by a point. A full date covers one day, a
 * month-only date its month and a year-only date its whole year (in the
 * point's own calendar). A day without a month is ignored.
 */
export const toJdn = (point: DatePoint): JdnRange => {
  const system = SYSTEMS[point.calendar];
  const year = astronomicalYear(point);
  const { month } = point;
  if (!isValidMonth(system, month)) {
    return {
      max: system.toJdn(year + 1, 1, 1) - 1,
      min: system.toJdn(year, 1, 1),
    };
  }
  if (point.day === undefined) {
    const min = system.toJdn(year, month, 1);
    return { max: min + system.daysInMonth(year, month) - 1, min };
  }
  const jdn = system.toJdn(year, month, point.day);
  return { max: jdn, min: jdn };
};

/** The full date of a Julian Day Number in the given calendar. */
export const fromJdn = (
  jdn: number,
  calendar: Calendar = "GREGORIAN"
): DatePoint => {
  const { year, month, day } = SYSTEMS[calendar].fromJdn(Math.floor(jdn));
  if (year > 0) {
    return { calendar, day, month, year };
  }
  return { bce: true, calendar, day, month, year: 1 - year };
};

/** Astronomical proleptic Gregorian date, for year and age arithmetic. */
export const gregorianFromJdn = gregorianSystem.fromJdn;
