import { describe, expect, test } from "bun:test";

import { LOCALES } from "../../locale";
import { fromCanonical } from "../canonical";
import { formatDate, formatYears } from "../format";
import { toJdn } from "../jdn";
import { parseDate } from "../parse";
import type { HistoricalDate } from "../types";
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

  test("a text in one language is read back with every other locale", () => {
    const generator = createGenerator(11);
    for (let run = 0; run < 1000; run += 1) {
      const date = randomOrderedDate(generator);
      for (const written of LOCALES) {
        const text = formatDate(date, written);
        for (const reading of LOCALES) {
          expect([text, parseDate(text, { locale: reading })]).toEqual([
            text,
            date,
          ]);
        }
      }
    }
  });

  const ROMANCE: [canonical: string, es: string, fr: string, pt: string][] = [
    [
      "12 MAR 1743",
      "12 de marzo de 1743",
      "12 mars 1743",
      "12 de março de 1743",
    ],
    [
      "1 AUG 1850",
      "1 de agosto de 1850",
      "1er août 1850",
      "1 de agosto de 1850",
    ],
    ["APR 1743", "abril de 1743", "avril 1743", "abril de 1743"],
    [
      "ABT 12 MAR 1743",
      "hacia el 12 de marzo de 1743",
      "vers le 12 mars 1743",
      "cerca de 12 de março de 1743",
    ],
    ["ABT 1750", "hacia 1750", "vers 1750", "cerca de 1750"],
    [
      "BEF 12 MAR 1743",
      "antes del 12 de marzo de 1743",
      "avant le 12 mars 1743",
      "antes de 12 de março de 1743",
    ],
    ["AFT 1810", "después de 1810", "après 1810", "depois de 1810"],
    [
      "BET 1800 AND 3 MAY 1810",
      "entre 1800 y el 3 de mayo de 1810",
      "entre 1800 et le 3 mai 1810",
      "entre 1800 e 3 de maio de 1810",
    ],
    ["FROM 1800 TO 1810", "de 1800 a 1810", "de 1800 à 1810", "de 1800 a 1810"],
    [
      "FROM APR 1743 TO 3 MAY 1750",
      "de abril de 1743 al 3 de mayo de 1750",
      "d’avril 1743 au 3 mai 1750",
      "de abril de 1743 a 3 de maio de 1750",
    ],
    ["FROM 1800", "desde 1800", "depuis 1800", "desde 1800"],
    [
      "TO 12 OCT 1810",
      "hasta el 12 de octubre de 1810",
      "jusqu’au 12 octobre 1810",
      "até 12 de outubro de 1810",
    ],
    ["TO 1810", "hasta 1810", "jusqu’en 1810", "até 1810"],
    ["44 BCE", "44 a. C.", "44 av. J.-C.", "44 a.C."],
    [
      "JULIAN 12 MAR 1743",
      "12 de marzo de 1743 (jul.)",
      "12 mars 1743 (jul.)",
      "12 de março de 1743 (jul.)",
    ],
  ];

  test.each(ROMANCE)(
    "%p in Spanish, French and Portuguese",
    (canonical, es, fr, pt) => {
      const date = fromCanonical(canonical);
      expect(formatDate(date, "es")).toBe(es);
      expect(formatDate(date, "fr")).toBe(fr);
      expect(formatDate(date, "pt")).toBe(pt);
    }
  );

  test("tables abbreviate the month in Spanish, French and Portuguese", () => {
    const date = fromCanonical("ABT 12 FEB 1743");
    expect(formatDate(date, "es", { style: "short" })).toBe("~12 feb 1743");
    expect(formatDate(date, "fr", { style: "short" })).toBe("~12 févr. 1743");
    expect(formatDate(date, "pt", { style: "short" })).toBe("~12 fev. 1743");
  });
});

const years = (canonical: string, locale: (typeof LOCALES)[number] = "de") =>
  formatYears(fromCanonical(canonical), locale);

describe("formatYears", () => {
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
