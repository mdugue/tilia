import type { Locale } from "../locale";

export type Calendar = "GREGORIAN" | "JULIAN" | "FRENCH_REPUBLICAN" | "HEBREW";

export interface DatePoint {
  calendar: Calendar;
  /** Calendar year, always positive; see `bce`. */
  year: number;
  /**
   * 1-based month of the calendar. Hebrew: 1 = Tishrei .. 6 = Adar (Adar I
   * in leap years), 7 = Adar II, .. 13 = Elul. French Republican:
   * 1 = Vendémiaire .. 13 = jours complémentaires.
   */
  month?: number;
  day?: number;
  bce?: boolean;
  /**
   * Old/New Style double dating: "11 FEB 1731/32" has year 1731 and
   * dualYear 1732. The dual (New Style) year is the one used for calendar
   * arithmetic.
   */
  dualYear?: number;
}

export type DateQualifier = "EXACT" | "ABOUT" | "CALCULATED" | "ESTIMATED";

export type HistoricalDate =
  | {
      kind: "point";
      qualifier: DateQualifier;
      date: DatePoint;
      phrase?: string;
    }
  | { kind: "before"; date: DatePoint; phrase?: string }
  | { kind: "after"; date: DatePoint; phrase?: string }
  | { kind: "between"; from: DatePoint; to: DatePoint; phrase?: string }
  | { kind: "period"; from?: DatePoint; to?: DatePoint; phrase?: string }
  | { kind: "text"; text: string };

/** A date that is more than its text. */
export type DateBody = Exclude<HistoricalDate, { kind: "text" }>;

export type DateLocale = Locale;

export interface JdnRange {
  min: number;
  max: number;
}
