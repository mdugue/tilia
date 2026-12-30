import { describe, expect, test } from "bun:test";

import { toCanonical } from "../canonical";
import { fromJdn } from "../jdn";
import { dayWithoutYear, parseDate } from "../parse";
import type { DatePoint, HistoricalDate } from "../types";

/** Input and the canonical form of what it must parse to. */
const CASES: readonly (readonly [string, string])[] = [
  // German
  ["um 12. März 1743", "ABT 12 MAR 1743"],
  ["ca. 1750", "ABT 1750"],
  ["circa 1750", "ABT 1750"],
  ["etwa 1750", "ABT 1750"],
  ["vor 1810", "BEF 1810"],
  ["vor dem 3. Mai 1810", "BEF 3 MAY 1810"],
  ["nach Mai 1820", "AFT MAY 1820"],
  ["zwischen 1800 und 1810", "BET 1800 AND 1810"],
  ["zw. 1800 u. 1810", "BET 1800 AND 1810"],
  ["1800-1810", "BET 1800 AND 1810"],
  ["1800 – 1810", "BET 1800 AND 1810"],
  ["12.3.1800-15.3.1800", "BET 12 MAR 1800 AND 15 MAR 1800"],
  ["von 1900 bis 1910", "FROM 1900 TO 1910"],
  ["1900 bis 1910", "FROM 1900 TO 1910"],
  ["ab 1900", "FROM 1900"],
  ["seit Mai 1900", "FROM MAY 1900"],
  ["bis 1910", "TO 1910"],
  ["12.3.1743", "12 MAR 1743"],
  ["12.03.1743", "12 MAR 1743"],
  // Typed on a German number pad, whose decimal key gives a comma.
  ["27,06,1942", "27 JUN 1942"],
  ["vor 27,06,1942", "BEF 27 JUN 1942"],
  ["zwischen 1,2,1900 und 3,4,1901", "BET 1 FEB 1900 AND 3 APR 1901"],
  ["03.1743", "MAR 1743"],
  ["März 1743", "MAR 1743"],
  ["am 12. März 1743", "12 MAR 1743"],
  ["1743", "1743"],
  ["geschätzt 1700", "EST 1700"],
  ["gesch. 1700", "EST 1700"],
  ["errechnet 1701", "CAL 1701"],
  ["berechnet 1701", "CAL 1701"],
  ["44 v. Chr.", "44 BCE"],
  ["44 v.Chr.", "44 BCE"],
  ["15. März 44 v. Chr.", "15 MAR 44 BCE"],
  ["800 n. Chr.", "800"],
  ["12. März 1743 (jul.)", "JULIAN 12 MAR 1743"],
  ["um 1700 (jul.)", "ABT JULIAN 1700"],
  ["12. März 1743 (laut Kirchenbuch)", "12 MAR 1743 (laut Kirchenbuch)"],
  [
    "um 12. März 1743 (jul.) (laut Kirchenbuch)",
    "ABT JULIAN 12 MAR 1743 (laut Kirchenbuch)",
  ],
  ["~1750", "ABT 1750"],
  ["<1810", "BEF 1810"],
  [">1820", "AFT 1820"],
  // English
  ["about March 12, 1743", "ABT 12 MAR 1743"],
  ["abt. 1750", "ABT 1750"],
  ["c. 1750", "ABT 1750"],
  ["12 March 1743", "12 MAR 1743"],
  ["Mar 12 1743", "12 MAR 1743"],
  ["March 1743", "MAR 1743"],
  ["before 1810", "BEF 1810"],
  ["after 1820", "AFT 1820"],
  ["between 1800 and 1810", "BET 1800 AND 1810"],
  ["from 1900 to 1910", "FROM 1900 TO 1910"],
  ["until 1910", "TO 1910"],
  ["estimated 1700", "EST 1700"],
  ["calculated 1701", "CAL 1701"],
  ["44 BC", "44 BCE"],
  ["44 BCE", "44 BCE"],
  ["AD 800", "(AD 800)"],
  ["800 AD", "800"],
  ["1743-03-12", "12 MAR 1743"],
  // GEDCOM 5.5.1 and 7.0
  ["ABT 12 MAR 1743", "ABT 12 MAR 1743"],
  ["BEF 1810", "BEF 1810"],
  ["AFT MAY 1820", "AFT MAY 1820"],
  ["BET 1800 AND 1810", "BET 1800 AND 1810"],
  ["FROM 1900 TO 1910", "FROM 1900 TO 1910"],
  ["FROM 1900", "FROM 1900"],
  ["TO 1910", "TO 1910"],
  ["CAL 1701", "CAL 1701"],
  ["EST 1700", "EST 1700"],
  ["11 FEB 1731/32", "11 FEB 1731/32"],
  ["11 FEB 1731/1732", "11 FEB 1731/32"],
  ["11 FEB 1699/00", "11 FEB 1699/00"],
  ["44 B.C.", "44 BCE"],
  ["@#DJULIAN@ 5 OCT 1582", "JULIAN 5 OCT 1582"],
  ["JULIAN 5 OCT 1582", "JULIAN 5 OCT 1582"],
  ["@#DGREGORIAN@ 15 OCT 1582", "15 OCT 1582"],
  ["@#DFRENCH R@ 13 VEND 3", "FRENCH_R 13 VEND 3"],
  ["FRENCH_R 13 VEND 3", "FRENCH_R 13 VEND 3"],
  ["FRENCH_R 3 COMP 3", "FRENCH_R 3 COMP 3"],
  ["@#DHEBREW@ 13 TSH 5600", "HEBREW 13 TSH 5600"],
  ["HEBREW 13 TSH 5600", "HEBREW 13 TSH 5600"],
  ["HEBREW ADS 5784", "HEBREW ADS 5784"],
  ["BET JULIAN 1 JAN 1700 AND 1705", "BET JULIAN 1 JAN 1700 AND 1705"],
  ["ABT @#DJULIAN@ 1700", "ABT JULIAN 1700"],
  ["INT 1850 (laut Grabstein)", "1850 (laut Grabstein)"],
  ["  abt   12  mar  1743 ", "ABT 12 MAR 1743"],
  // French Republican and Hebrew free text
  ["13 Vendémiaire III", "FRENCH_R 13 VEND 3"],
  ["13 vendémiaire an 3", "FRENCH_R 13 VEND 3"],
  ["18 Brumaire an VIII", "FRENCH_R 18 BRUM 8"],
  ["3 jour complémentaire an III", "FRENCH_R 3 COMP 3"],
  ["an III (franz. Rep.)", "FRENCH_R 3"],
  ["13 Tishrei 5600", "HEBREW 13 TSH 5600"],
  ["1 Adar II 5784", "HEBREW 1 ADS 5784"],
  ["5600 (hebr.)", "HEBREW 5600"],
  ["Mai 5 n. Chr.", "MAY 5"],
  ["05.5 n. Chr.", "MAY 5"],
  // A day without a year is no month of the year 5
  ["12.5.", "(12.5.)"],
  ["12.5", "(12.5)"],
  ["May 5", "(May 5)"],
  ["um 12.5.", "(um 12.5.)"],
  // Not dates
  ["(unbekannt)", "(unbekannt)"],
  ["irgendwann", "(irgendwann)"],
  ["Ostern 1743", "(Ostern 1743)"],
  ["1914-18", "(1914-18)"],
  ["1810-1800", "(1810-1800)"],
  ["32.1.1800", "(32.1.1800)"],
  ["12.13.1800", "(12.13.1800)"],
  ["1731/35", "(1731/35)"],
  ["12 MAR 1743 (ohne Ende", "(12 MAR 1743 (ohne Ende)"],
  ["JULIAN 13 VEND 3", "(JULIAN 13 VEND 3)"],
  ["17433", "(17433)"],
];

/** German month names and abbreviations, by month. */
const GERMAN_MONTHS: readonly (readonly string[])[] = [
  ["Jan", "Jan.", "Jän", "Januar", "Jänner"],
  ["Feb", "Feb.", "Februar", "Feber"],
  ["Mär", "Mrz", "Mrz.", "März", "Maerz"],
  ["Apr", "Apr.", "April"],
  ["Mai"],
  ["Jun", "Juni"],
  ["Jul", "Juli"],
  ["Aug", "Aug.", "August"],
  ["Sep", "Sept.", "September"],
  ["Okt", "Okt.", "Oktober"],
  ["Nov", "Nov.", "November"],
  ["Dez", "Dez.", "Dezember"],
];

const ENGLISH_MONTHS: readonly (readonly string[])[] = [
  ["Jan", "January"],
  ["Feb", "February"],
  ["Mar", "March"],
  ["Apr", "April"],
  ["May"],
  ["Jun", "June"],
  ["Jul", "July"],
  ["Aug", "August"],
  ["Sep", "Sept", "September"],
  ["Oct", "October"],
  ["Nov", "November"],
  ["Dec", "December"],
];

const expectMonths = (
  names: readonly (readonly string[])[],
  calendar: "GREGORIAN" | "FRENCH_REPUBLICAN" | "HEBREW",
  prefix = ""
): void => {
  for (const [index, spellings] of names.entries()) {
    for (const spelling of spellings) {
      expect(parseDate(`${prefix}5 ${spelling} 1800`)).toEqual({
        date: { calendar, day: 5, month: index + 1, year: 1800 },
        kind: "point",
        qualifier: "EXACT",
      });
    }
  }
};

const point = (date: DatePoint): HistoricalDate => ({
  date,
  kind: "point",
  qualifier: "EXACT",
});

describe("parseDate", () => {
  test("empty input is null", () => {
    expect(parseDate("")).toBeNull();
    expect(parseDate("   \t")).toBeNull();
  });

  test.each(CASES)("%p -> %p", (input, canonical) => {
    const parsed = parseDate(input);
    expect(parsed).not.toBeNull();
    expect(parsed && toCanonical(parsed)).toBe(canonical);
  });

  test("the result does not depend on the locale for unambiguous input", () => {
    for (const [input] of CASES) {
      expect(parseDate(input, { locale: "en" })).toEqual(
        parseDate(input, { locale: "de" })
      );
    }
  });

  test("exact shapes", () => {
    expect(parseDate("um 12. März 1743")).toEqual({
      date: { calendar: "GREGORIAN", day: 12, month: 3, year: 1743 },
      kind: "point",
      qualifier: "ABOUT",
    });
    expect(parseDate("11 FEB 1731/32")).toEqual({
      date: {
        calendar: "GREGORIAN",
        day: 11,
        dualYear: 1732,
        month: 2,
        year: 1731,
      },
      kind: "point",
      qualifier: "EXACT",
    });
    expect(parseDate("44 v. Chr.")).toEqual({
      date: { bce: true, calendar: "GREGORIAN", year: 44 },
      kind: "point",
      qualifier: "EXACT",
    });
    expect(parseDate("INT 1850 (laut Grabstein)")).toEqual({
      date: { calendar: "GREGORIAN", year: 1850 },
      kind: "point",
      phrase: "laut Grabstein",
      qualifier: "EXACT",
    });
    expect(parseDate("ab 1900")).toEqual({
      from: { calendar: "GREGORIAN", year: 1900 },
      kind: "period",
    });
    expect(parseDate(" Ostern 1743 ")).toEqual({
      kind: "text",
      text: "Ostern 1743",
    });
  });

  test("numeric dates follow the locale", () => {
    const april3 = fromJdn(2_396_851);
    const march4 = fromJdn(2_396_821);
    expect(parseDate("03/04/1850")).toEqual(point(april3));
    expect(parseDate("03/04/1850", { locale: "de" })).toEqual(point(april3));
    expect(parseDate("03/04/1850", { locale: "en" })).toEqual(point(march4));
    // Dotted dates are day.month.year everywhere.
    expect(parseDate("03.04.1850", { locale: "en" })).toEqual(point(april3));
    // Without separators the numbers are read in the locale's order.
    expect(parseDate("3. 4. 1850")).toEqual(point(april3));
    // An impossible month settles the order.
    expect(parseDate("25/12/1850", { locale: "en" })).toEqual(
      parseDate("12/25/1850", { locale: "de" })
    );
    expect(parseDate("3/1850", { locale: "en" })).toEqual(
      point({ calendar: "GREGORIAN", month: 3, year: 1850 })
    );
  });

  test("month names and abbreviations", () => {
    expectMonths(GERMAN_MONTHS, "GREGORIAN");
    expectMonths(ENGLISH_MONTHS, "GREGORIAN");
    expectMonths(
      [
        ["JAN"],
        ["FEB"],
        ["MAR"],
        ["APR"],
        ["MAY"],
        ["JUN"],
        ["JUL"],
        ["AUG"],
        ["SEP"],
        ["OCT"],
        ["NOV"],
        ["DEC"],
      ],
      "GREGORIAN"
    );
  });

  test("French Republican and Hebrew GEDCOM month codes", () => {
    const french = "VEND BRUM FRIM NIVO PLUV VENT GERM FLOR PRAI MESS THER";
    expectMonths(
      [...french.split(" "), "FRUC", "COMP"].map((code) => [code]),
      "FRENCH_REPUBLICAN",
      "FRENCH_R "
    );
    expectMonths(
      "TSH CSH KSL TVT SHV ADR ADS NSN IYR SVN TMZ AAV ELL"
        .split(" ")
        .map((code) => [code]),
      "HEBREW",
      "@#DHEBREW@ "
    );
  });
});

test("a day without a year is recognised as one", () => {
  const may12 = { day: 12, month: 5 };
  for (const text of ["12.5.", "12.5", "12. 5.", "12. Mai", "May 12", "12/5"]) {
    expect([text, dayWithoutYear(text)]).toEqual([text, may12]);
  }
  expect(dayWithoutYear("5/12", { locale: "en" })).toEqual(may12);
  expect(dayWithoutYear("29.2.")).toEqual({ day: 29, month: 2 });
  for (const text of [
    "",
    "12",
    "1743",
    "12.1743",
    "Ostern",
    "32.5.",
    "um 12.5.",
  ]) {
    expect([text, dayWithoutYear(text)]).toEqual([text, null]);
  }
});
