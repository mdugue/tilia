import { findChild, node } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";

const MONTHS: readonly string[] = [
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
];
const TIME_PART_WIDTH = 2;
const DAY = /^(?<day>\d{1,2}) (?<month>[A-Z]{3}) (?<year>\d{4})$/u;
const TIME =
  /^(?<hours>\d{1,2}):(?<minutes>\d{2})(?::(?<seconds>\d{2})(?:\.\d+)?)?Z?$/u;

const pad = (value: number): string =>
  String(value).padStart(TIME_PART_WIDTH, "0");

/**
 * An exact date with its time of day, in UTC: the shape of `HEAD.DATE`,
 * `CHAN.DATE` and `CREA.DATE`. GEDCOM 7 marks the time as UTC with a `Z`;
 * 5.5.1 has no notion of a time zone.
 */
export const stampDateNode = (at: Date, isModern: boolean): GedcomNode => {
  const month = MONTHS[at.getUTCMonth()] ?? "JAN";
  const time = [at.getUTCHours(), at.getUTCMinutes(), at.getUTCSeconds()]
    .map(pad)
    .join(":");
  return node("DATE", `${at.getUTCDate()} ${month} ${at.getUTCFullYear()}`, [
    node("TIME", isModern ? `${time}Z` : time),
  ]);
};

/** `CHAN` or `CREA` for a row timestamp in milliseconds. */
export const stampNode = (
  tag: "CHAN" | "CREA",
  milliseconds: number,
  isModern: boolean
): GedcomNode =>
  node(tag, undefined, [stampDateNode(new Date(milliseconds), isModern)]);

/** The DATE of a holder that has nothing else, with nothing but a TIME. */
const plainDateOf = (holder: GedcomNode): GedcomNode | undefined => {
  const date = findChild(holder, "DATE");
  const isPlain =
    holder.value === undefined &&
    holder.pointer === undefined &&
    holder.children.length === 1 &&
    date?.children.length === 1 &&
    date.children[0]?.tag === "TIME";
  return isPlain ? date : undefined;
};

/**
 * Milliseconds of a `CHAN` / `CREA` structure that holds nothing but an
 * exact date with its time; null for anything richer or vaguer (a date
 * without a time, a note), which the caller then keeps as it is. Times
 * without a zone count as UTC.
 */
export const readStamp = (holder: GedcomNode): number | null => {
  const date = plainDateOf(holder);
  const day = DAY.exec(date?.value?.trim().toUpperCase() ?? "")?.groups;
  const time = TIME.exec(date?.children[0]?.value?.trim() ?? "")?.groups;
  const month = MONTHS.indexOf(day?.month ?? "");
  if (!(day && time) || month === -1) {
    return null;
  }
  const milliseconds = Date.UTC(
    Number(day.year),
    month,
    Number(day.day),
    Number(time.hours),
    Number(time.minutes),
    Number(time.seconds ?? 0)
  );
  return Number.isNaN(milliseconds) ? null : milliseconds;
};
