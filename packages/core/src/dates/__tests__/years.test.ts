import { describe, expect, test } from "bun:test";

import { LOCALES } from "../../locale";
import { fromCanonical } from "../canonical";
import { formatYearRange, formatYears } from "../years";

const years = (canonical: string, locale: (typeof LOCALES)[number] = "de") =>
  formatYears(fromCanonical(canonical), locale);

describe("formatYears", () => {
  test("a year before Christ says so, in every language", () => {
    expect(LOCALES.map((locale) => years("44 BCE", locale))).toEqual([
      "44 v. Chr.",
      "44 BC",
      "44 a. C.",
      "44 av. J.-C.",
      "44 a.C.",
    ]);
    expect(years("BET 45 BCE AND 44 BCE")).toBe("45/44 v. Chr.");
    expect(years("BET 1 BCE AND 2")).toBe("1 v. Chr./2 n. Chr.");
    expect(years("BET 100 BCE AND 44 BCE")).toBe("100–44 v. Chr.");
    expect(years("14 AUG 14")).toBe("14 n. Chr.");
  });

  test("a date that names a year gives that year", () => {
    expect(years("12 MAR 1743")).toBe("1743");
    expect(years("ABT 1750")).toBe("1750");
    expect(formatYears(null, "de")).toBe("");
  });

  test("a date that leaves a few years open gives them all", () => {
    expect(years("BET 1883 AND 1885")).toBe("1883/85");
    expect(years("BET 1899 AND 1901")).toBe("1899/1901");
    expect(years("BET 1880 AND 1890")).toBe("1880/90");
  });

  test("a wide date gives its century, in every language", () => {
    expect(LOCALES.map((locale) => years("BET 1800 AND 1899", locale))).toEqual(
      ["19. Jh.", "19th c.", "s.\u00A0XIX", "XIXe\u00A0s.", "séc.\u00A0XIX"]
    );
    expect(LOCALES.map((locale) => years("BET 1790 AND 1820", locale))).toEqual(
      [
        "18./19. Jh.",
        "18th/19th c.",
        "s.\u00A0XVIII/XIX",
        "XVIIIe/XIXe\u00A0s.",
        "séc.\u00A0XVIII/XIX",
      ]
    );
    expect(years("BET 1650 AND 1850")).toBe("17.–19. Jh.");
    expect(years("BET 1900 AND 1999", "en")).toBe("20th c.");
    expect(years("BET 2000 AND 2099", "en")).toBe("21st c.");
  });
});

test("a span of years says the era they share once", () => {
  expect(LOCALES.map((locale) => formatYearRange(-44, -10, locale))).toEqual([
    "44–10 v. Chr.",
    "44–10 BC",
    "44–10 a. C.",
    "44–10 av. J.-C.",
    "44–10 a.C.",
  ]);
  expect(formatYearRange(-63, 14, "de")).toBe("63 v. Chr.–14 n. Chr.");
  expect(formatYearRange(14, 68, "de")).toBe("14–68 n. Chr.");
  expect(formatYearRange(1743, 1810, "de")).toBe("1743–1810");
  expect(formatYearRange(1743, 1743, "de")).toBe("1743");
});
