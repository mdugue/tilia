import { describe, expect, test } from "bun:test";

import { easterSunday, likelyCalendar, readFeastDate } from "../feasts";

describe("easterSunday", () => {
  test("Gregorian dates of known years", () => {
    expect(easterSunday(2024, "GREGORIAN")).toEqual({ day: 31, month: 3 });
    expect(easterSunday(1818, "GREGORIAN")).toEqual({ day: 22, month: 3 });
    expect(easterSunday(2038, "GREGORIAN")).toEqual({ day: 25, month: 4 });
  });

  test("Julian date of a known year", () => {
    // Orthodox Easter 2024 was 5 May (Gregorian) = 22 April (Julian).
    expect(easterSunday(2024, "JULIAN")).toEqual({ day: 22, month: 4 });
  });
});

describe("readFeastDate", () => {
  test("a movable feast with its year in the text", () => {
    const reading = readFeastDate("Dominica Laetare 1743", "GREGORIAN");
    expect(reading?.date).toEqual({
      calendar: "GREGORIAN",
      day: 24,
      month: 3,
      year: 1743,
    });
    expect(reading?.weekday).toBe("Sonntag");
    expect(reading?.explanation).toBe("Laetare, 3 Wochen vor Ostern");
  });

  test("a weekday after a fixed feast", () => {
    const reading = readFeastDate("Montag nach Martini", "GREGORIAN", 1801);
    expect(reading?.date).toEqual({
      calendar: "GREGORIAN",
      day: 16,
      month: 11,
      year: 1801,
    });
  });

  test("counted Sundays after Trinity", () => {
    const reading = readFeastDate(
      "3. Sonntag nach Trinitatis 2024",
      "GREGORIAN"
    );
    expect(reading?.date).toEqual({
      calendar: "GREGORIAN",
      day: 16,
      month: 6,
      year: 2024,
    });
  });

  test("a weekday before a feast", () => {
    const reading = readFeastDate("Sonntag vor Weihnachten 2024", "GREGORIAN");
    expect(reading?.date).toEqual({
      calendar: "GREGORIAN",
      day: 22,
      month: 12,
      year: 2024,
    });
  });

  test("the same phrase gives a different day in the Julian calendar", () => {
    const julian = readFeastDate("Ostern 1690", "JULIAN");
    const gregorian = readFeastDate("Ostern 1690", "GREGORIAN");
    expect(julian?.date).not.toEqual(gregorian?.date);
  });

  test("unknown words and a missing year give nothing", () => {
    expect(readFeastDate("Kirmes 1750", "GREGORIAN")).toBeNull();
    expect(readFeastDate("Laetare", "GREGORIAN")).toBeNull();
  });
});

test("likelyCalendar leaves the years between the reforms open", () => {
  expect(likelyCalendar(1550)).toBe("JULIAN");
  expect(likelyCalendar(1650)).toBeNull();
  expect(likelyCalendar(1750)).toBe("GREGORIAN");
});
