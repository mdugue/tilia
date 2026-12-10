import { describe, expect, test } from "bun:test";

import {
  calendarAnswer,
  dayFromNumber,
  dayNumber,
  isCalendarDay,
} from "../calendar";
import { de } from "../content/de";
import { en } from "../content/en";

const texts = de.glossary.calculators.calendar;

/** The answer with plain spaces; a written date keeps to one line. */
const answer = (...args: Parameters<typeof calendarAnswer>): string[] =>
  calendarAnswer(...args).map((line) => line.replaceAll("\u00A0", " "));

describe("the calendar calculator", () => {
  test("knows the day the Gregorian calendar began", () => {
    // Thursday 4 October 1582 (Julian) was followed by Friday 15 October (Gregorian).
    const last = dayNumber({ day: 4, month: 10, year: 1582 }, "julian");
    expect(dayNumber({ day: 15, month: 10, year: 1582 }, "gregorian")).toBe(
      last + 1
    );
    expect(dayNumber({ day: 1, month: 1, year: 2000 }, "gregorian")).toBe(
      2_451_545
    );
    expect(dayFromNumber(2_451_545, "julian")).toEqual({
      day: 19,
      month: 12,
      year: 1999,
    });
  });

  test("knows the leap days of each calendar", () => {
    expect(isCalendarDay({ day: 29, month: 2, year: 1700 }, "julian")).toBe(
      true
    );
    expect(isCalendarDay({ day: 29, month: 2, year: 1700 }, "gregorian")).toBe(
      false
    );
    expect(isCalendarDay({ day: 29, month: 2, year: 2000 }, "gregorian")).toBe(
      true
    );
    expect(isCalendarDay({ day: 1, month: 1, year: 999 }, "julian")).toBe(
      false
    );
  });

  test("names both dates, the gap and the weekday", () => {
    expect(
      answer({ day: 3, month: 2, year: 1700 }, "julian", texts, "de")
    ).toEqual([
      "Der 3. Februar 1700 julianisch ist der 13. Februar 1700 gregorianisch.",
      "Die beiden Daten liegen 10 Tage auseinander, der Wochentag ist in beiden ein Samstag.",
    ]);
    // In 1700 the Julian calendar has a 29 February, so the gap grows to 11.
    expect(
      answer({ day: 1, month: 3, year: 1700 }, "gregorian", texts, "de")
    ).toEqual([
      "Der 1. März 1700 gregorianisch ist der 19. Februar 1700 julianisch.",
      "Die beiden Daten liegen 11 Tage auseinander, der Wochentag ist in beiden ein Montag.",
    ]);
    expect(
      answer(
        { day: 4, month: 10, year: 1582 },
        "julian",
        en.glossary.calculators.calendar,
        "en"
      )
    ).toEqual([
      "4 October 1582 in the Julian calendar is 14 October 1582 in the Gregorian one.",
      "The two dates are 10 days apart, and the weekday is a Thursday in both. Before 15 October 1582 every country still used the Julian calendar.",
    ]);
    expect(
      answer({ day: 31, month: 4, year: 1700 }, "julian", texts, "de")
    ).toEqual([texts.invalid]);
  });
});
