import { floorDiv, floorMod } from "./calendar-system";
import type { CalendarDate, CalendarSystem } from "./calendar-system";

const MONTHS_PER_YEAR = 12;

/*
 * Richards' algorithm (Explanatory Supplement to the Astronomical Almanac,
 * 2013, ch. 15). The year is shifted so that it starts in March, which puts
 * the leap day at its end.
 */
const civilToJdn = (
  year: number,
  month: number,
  day: number,
  gregorian: boolean
): number => {
  const shift = floorDiv(14 - month, MONTHS_PER_YEAR);
  const shiftedYear = year + 4800 - shift;
  const shiftedMonth = month + MONTHS_PER_YEAR * shift - 3;
  const julian =
    day +
    floorDiv(153 * shiftedMonth + 2, 5) +
    365 * shiftedYear +
    floorDiv(shiftedYear, 4);
  if (!gregorian) {
    return julian - 32_083;
  }
  return (
    julian - floorDiv(shiftedYear, 100) + floorDiv(shiftedYear, 400) - 32_045
  );
};

const jdnToCivil = (jdn: number, gregorian: boolean): CalendarDate => {
  const centuryShift = gregorian
    ? floorDiv(floorDiv(4 * jdn + 274_277, 146_097) * 3, 4) - 38
    : 0;
  const shifted = 4 * (jdn + 1401 + centuryShift) + 3;
  const dayOfCycle = 5 * floorDiv(floorMod(shifted, 1461), 4) + 2;
  const day = floorDiv(floorMod(dayOfCycle, 153), 5) + 1;
  const month = floorMod(floorDiv(dayOfCycle, 153) + 2, MONTHS_PER_YEAR) + 1;
  const year =
    floorDiv(shifted, 1461) - 4716 + floorDiv(14 - month, MONTHS_PER_YEAR);
  return { day, month, year };
};

const createCivilSystem = (gregorian: boolean): CalendarSystem => {
  const toJdn = (year: number, month: number, day: number): number =>
    civilToJdn(year, month, day, gregorian);
  return {
    daysInMonth: (year, month) =>
      month === MONTHS_PER_YEAR
        ? toJdn(year + 1, 1, 1) - toJdn(year, month, 1)
        : toJdn(year, month + 1, 1) - toJdn(year, month, 1),
    fromJdn: (jdn) => jdnToCivil(jdn, gregorian),
    monthCount: MONTHS_PER_YEAR,
    toJdn,
  };
};

export const gregorianSystem = createCivilSystem(true);
export const julianSystem = createCivilSystem(false);
