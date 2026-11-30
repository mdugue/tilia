import { describe, expect, test } from "bun:test";

import { fromCanonical } from "../canonical";
import { formatDate } from "../format";
import { toJdn } from "../jdn";
import { parseDate } from "../parse";
import type { DateLocale, HistoricalDate } from "../types";
import { createGenerator, randomDate } from "./generators";
import type { Generator } from "./generators";

/** Canonical date, German long, English long, German short, English short. */
const CASES: readonly (readonly [string, string, string, string, string])[] = [
  [
    "ABT 12 MAR 1743",
    "um 12. März 1743",
    "about 12 March 1743",
    "~12.03.1743",
    "~12 Mar 1743",
  ],
  [
    "12 MAR 1743",
    "12. März 1743",
    "12 March 1743",
    "12.03.1743",
    "12 Mar 1743",
  ],
  ["MAR 1743", "März 1743", "March 1743", "03.1743", "Mar 1743"],
  ["1743", "1743", "1743", "1743", "1743"],
  ["BEF 1810", "vor 1810", "before 1810", "<1810", "<1810"],
  ["AFT MAY 1820", "nach Mai 1820", "after May 1820", ">05.1820", ">May 1820"],
  [
    "BET 1800 AND 1810",
    "zwischen 1800 und 1810",
    "between 1800 and 1810",
    "1800–1810",
    "1800–1810",
  ],
  [
    "FROM 1900 TO 1910",
    "von 1900 bis 1910",
    "from 1900 to 1910",
    "von 1900 bis 1910",
    "from 1900 to 1910",
  ],
  ["FROM 1900", "ab 1900", "from 1900", "ab 1900", "from 1900"],
  ["TO 1910", "bis 1910", "until 1910", "bis 1910", "until 1910"],
  ["EST 1700", "geschätzt 1700", "estimated 1700", "gesch. 1700", "est. 1700"],
  ["CAL 1701", "errechnet 1701", "calculated 1701", "err. 1701", "calc. 1701"],
  [
    "JULIAN 12 MAR 1743",
    "12. März 1743 (jul.)",
    "12 March 1743 (Julian)",
    "12.03.1743 (jul.)",
    "12 Mar 1743 (Julian)",
  ],
  ["44 BCE", "44 v. Chr.", "44 BC", "44 v. Chr.", "44 BC"],
  [
    "15 MAR 44 BCE",
    "15. März 44 v. Chr.",
    "15 March 44 BC",
    "15.03.44 v. Chr.",
    "15 Mar 44 BC",
  ],
  [
    "11 FEB 1731/32",
    "11. Februar 1731/32",
    "11 February 1731/32",
    "11.02.1731/32",
    "11 Feb 1731/32",
  ],
  [
    "FRENCH_R 18 BRUM 8",
    "18. Brumaire VIII",
    "18 Brumaire VIII",
    "18. Brumaire VIII",
    "18 Brumaire VIII",
  ],
  [
    "FRENCH_R 3",
    "III (franz. Rep.)",
    "III (French Rep.)",
    "III (franz. Rep.)",
    "III (French Rep.)",
  ],
  [
    "HEBREW 13 TSH 5600",
    "13. Tishrei 5600",
    "13 Tishrei 5600",
    "13. Tishrei 5600",
    "13 Tishrei 5600",
  ],
  [
    "HEBREW 5600",
    "5600 (hebr.)",
    "5600 (Hebrew)",
    "5600 (hebr.)",
    "5600 (Hebrew)",
  ],
  [
    "ABT 1850 (laut Grabstein)",
    "um 1850 (laut Grabstein)",
    "about 1850 (laut Grabstein)",
    "~1850 (laut Grabstein)",
    "~1850 (laut Grabstein)",
  ],
  [
    "(kurz nach Ostern)",
    "kurz nach Ostern",
    "kurz nach Ostern",
    "kurz nach Ostern",
    "kurz nach Ostern",
  ],
  ["FROM TO (unklar)", "(unklar)", "(unklar)", "(unklar)", "(unklar)"],
];

const LOCALES: readonly DateLocale[] = ["de", "en"];
const STYLES = ["long", "short"] as const;

/** Dash ranges only read back in chronological order. */
const randomOrderedDate = (generator: Generator): HistoricalDate => {
  const date = randomDate(generator);
  if (date.kind !== "between") {
    return date;
  }
  const inOrder = toJdn(date.from).min <= toJdn(date.to).min;
  return inOrder ? date : { ...date, from: date.to, to: date.from };
};

describe("formatDate", () => {
  test.each(CASES)("%p", (canonical, deLong, enLong, deShort, enShort) => {
    const date = fromCanonical(canonical);
    expect(formatDate(date, "de")).toBe(deLong);
    expect(formatDate(date, "en")).toBe(enLong);
    expect(formatDate(date, "de", { style: "long" })).toBe(deLong);
    expect(formatDate(date, "de", { style: "short" })).toBe(deShort);
    expect(formatDate(date, "en", { style: "short" })).toBe(enShort);
  });

  test("parseDate reads back every example", () => {
    for (const [canonical] of CASES.slice(0, -2)) {
      const date = fromCanonical(canonical);
      for (const locale of LOCALES) {
        for (const style of STYLES) {
          const text = formatDate(date, locale, { style });
          expect(parseDate(text, { locale })).toEqual(date);
        }
      }
    }
  });

  test("parseDate(formatDate(d)) equals d for generated dates", () => {
    const generator = createGenerator(7);
    for (let run = 0; run < 3000; run += 1) {
      const date = randomOrderedDate(generator);
      for (const locale of LOCALES) {
        for (const style of STYLES) {
          const text = formatDate(date, locale, { style });
          expect(parseDate(text, { locale })).toStrictEqual(date);
        }
      }
    }
  });

  test("a German text is read back with the English locale and vice versa", () => {
    const generator = createGenerator(11);
    for (let run = 0; run < 1000; run += 1) {
      const date = randomOrderedDate(generator);
      expect(parseDate(formatDate(date, "de"), { locale: "en" })).toEqual(date);
      expect(parseDate(formatDate(date, "en"), { locale: "de" })).toEqual(date);
    }
  });
});
