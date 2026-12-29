import {
  bodyToString,
  fromCanonical,
  parseCanonicalBody,
  toCanonical,
} from "./canonical";
import { parseDate } from "./parse";
import type { DateBody, DatePoint, HistoricalDate } from "./types";

type GedcomVersion = "5.5.1" | "7.0";

const pointsOf = (date: DateBody): (DatePoint | undefined)[] => {
  if (date.kind === "between" || date.kind === "period") {
    return [date.from, date.to];
  }
  return [date.date];
};

const hasDualYear = (date: DateBody): boolean =>
  pointsOf(date).some((point) => point?.dualYear !== undefined);

const toGedcom551 = (date: DateBody): { value: string; phrase?: string } => {
  const value = bodyToString(date, "5.5.1");
  if (date.phrase === undefined) {
    return { value };
  }
  if (value === "") {
    return { value: `(${date.phrase})` };
  }
  if (date.kind === "point" && date.qualifier === "EXACT") {
    return { value: `INT ${value} (${date.phrase})` };
  }
  return { phrase: date.phrase, value };
};

const toGedcom7 = (date: DateBody): { value: string; phrase?: string } => {
  const value = bodyToString(date, "7.0");
  if (hasDualYear(date)) {
    return { phrase: toCanonical(date), value };
  }
  return date.phrase === undefined ? { value } : { phrase: date.phrase, value };
};

/**
 * GEDCOM date value of a date.
 *
 * 5.5.1: calendar escapes ("@#DJULIAN@"), "B.C.", dual years, and the
 * phrase inline where the grammar has a place for it: an exact date with a
 * phrase is "INT date (phrase)", a text-only date "(text)". For all other
 * shapes the phrase is returned separately, for the caller to write as a
 * note.
 *
 * 7.0: calendar keywords ("JULIAN", "FRENCH_R", "HEBREW"), "BCE", and the
 * phrase always separately, for the PHRASE substructure. GEDCOM 7 has no
 * dual years, so the value carries the New Style year and the double-dated
 * original becomes the phrase, followed by the date's own one in
 * parentheses: "11 FEB 1731/32 (Old Style)".
 */
export const toGedcom = (
  date: HistoricalDate,
  version: GedcomVersion
): { value: string; phrase?: string } => {
  if (date.kind === "text") {
    return version === "7.0"
      ? { phrase: date.text, value: "" }
      : { value: `(${date.text})` };
  }
  return version === "7.0" ? toGedcom7(date) : toGedcom551(date);
};

/** Undoes the dual-year phrase that `toGedcom` writes for GEDCOM 7. */
const restoreDualYear = (value: string, phrase: string): DateBody | null => {
  const original = fromCanonical(phrase);
  const matches =
    original.kind !== "text" &&
    hasDualYear(original) &&
    bodyToString(original, "7.0") === value;
  return matches ? original : null;
};

/**
 * Reads a GEDCOM 5.5.1 or 7.0 date value, with the PHRASE substructure of
 * GEDCOM 7 if there is one. Lenient about case and spacing. Returns `null`
 * when both value and phrase are empty.
 */
export const fromGedcom = (
  value: string,
  phrase?: string
): HistoricalDate | null => {
  // "MAY 5" is the year 5 in a file, whose dates always name the year.
  const date = parseCanonicalBody(value.trim()) ?? parseDate(value);
  if (phrase === undefined) {
    return date;
  }
  if (date === null) {
    return phrase.trim() === "" ? null : { kind: "text", text: phrase };
  }
  if (date.kind === "text") {
    return { kind: "text", text: `${date.text} (${phrase})` };
  }
  return restoreDualYear(value.trim(), phrase) ?? { ...date, phrase };
};
