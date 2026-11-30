export interface CalendarDate {
  /** Astronomical year: 1 BCE is 0, 2 BCE is -1. */
  year: number;
  month: number;
  day: number;
}

/** Arithmetic of one calendar, on astronomical years and Julian Day Numbers. */
export interface CalendarSystem {
  monthCount: number;
  toJdn: (year: number, month: number, day: number) => number;
  fromJdn: (jdn: number) => CalendarDate;
  daysInMonth: (year: number, month: number) => number;
}

export const floorDiv = (dividend: number, divisor: number): number =>
  Math.floor(dividend / divisor);

export const floorMod = (dividend: number, divisor: number): number =>
  dividend - divisor * Math.floor(dividend / divisor);
