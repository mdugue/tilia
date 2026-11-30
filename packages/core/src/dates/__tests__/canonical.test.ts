import { describe, expect, test } from "bun:test";

import { fromCanonical, toCanonical } from "../canonical";
import type { DatePoint, HistoricalDate } from "../types";
import { createGenerator, randomDate, randomPoint } from "./generators";
import type { Generator } from "./generators";

const point = (year: number, month?: number, day?: number): DatePoint => ({
  calendar: "GREGORIAN",
  year,
  ...(month === undefined ? {} : { month }),
  ...(day === undefined ? {} : { day }),
});

const EXAMPLES: readonly (readonly [HistoricalDate, string])[] = [
  [
    { date: point(1743, 3, 12), kind: "point", qualifier: "ABOUT" },
    "ABT 12 MAR 1743",
  ],
  [{ date: point(1743), kind: "point", qualifier: "EXACT" }, "1743"],
  [{ date: point(1701), kind: "point", qualifier: "CALCULATED" }, "CAL 1701"],
  [{ date: point(1700), kind: "point", qualifier: "ESTIMATED" }, "EST 1700"],
  [{ date: point(1810), kind: "before" }, "BEF 1810"],
  [{ date: point(1820, 5), kind: "after" }, "AFT MAY 1820"],
  [
    {
      from: { calendar: "JULIAN", day: 1, month: 1, year: 1700 },
      kind: "between",
      to: point(1705),
    },
    "BET JULIAN 1 JAN 1700 AND 1705",
  ],
  [{ from: point(1900), kind: "period", to: point(1910) }, "FROM 1900 TO 1910"],
  [{ from: point(1900), kind: "period" }, "FROM 1900"],
  [{ kind: "period", to: point(1910) }, "TO 1910"],
  [{ kind: "period" }, "FROM TO"],
  [
    {
      date: { ...point(1731, 2, 11), dualYear: 1732 },
      kind: "point",
      qualifier: "EXACT",
    },
    "11 FEB 1731/32",
  ],
  [
    {
      date: { ...point(1699), dualYear: 1700 },
      kind: "point",
      qualifier: "EXACT",
    },
    "1699/00",
  ],
  [
    {
      date: { ...point(1731), dualYear: 1735 },
      kind: "point",
      qualifier: "EXACT",
    },
    "1731/1735",
  ],
  [
    {
      date: { ...point(44, 3, 15), bce: true },
      kind: "point",
      qualifier: "EXACT",
    },
    "15 MAR 44 BCE",
  ],
  [
    {
      date: { calendar: "FRENCH_REPUBLICAN", day: 13, month: 1, year: 3 },
      kind: "point",
      qualifier: "EXACT",
    },
    "FRENCH_R 13 VEND 3",
  ],
  [
    {
      date: { calendar: "HEBREW", day: 13, month: 1, year: 5600 },
      kind: "point",
      qualifier: "EXACT",
    },
    "HEBREW 13 TSH 5600",
  ],
  [
    {
      date: point(1850),
      kind: "point",
      phrase: "laut Grabstein",
      qualifier: "EXACT",
    },
    "1850 (laut Grabstein)",
  ],
  [{ date: point(1850), kind: "before", phrase: "" }, "BEF 1850 ()"],
  [{ kind: "text", text: "kurz nach Ostern" }, "(kurz nach Ostern)"],
  [{ kind: "text", text: "" }, "()"],
];

const TEXTS = [
  "",
  "kurz nach Ostern",
  "1850",
  "(doppelt)",
  "a) (b",
  "ABT 1850 (x)",
  " mit Rand ",
  "FROM TO",
];

/** Also covers what only the storage form can hold. */
const randomStoredPoint = (generator: Generator): DatePoint => {
  const stored = randomPoint(generator);
  if (generator.chance(0.1)) {
    stored.year = generator.integer(1, 250_000);
  }
  if (stored.day !== undefined && generator.chance(0.2)) {
    stored.day = generator.integer(29, 99);
  }
  if (generator.chance(0.1)) {
    stored.dualYear = generator.integer(1, 12_000);
  }
  return stored;
};

describe("canonical storage form", () => {
  test.each(EXAMPLES)("%j <-> %p", (date, canonical) => {
    expect(toCanonical(date)).toBe(canonical);
    expect(fromCanonical(canonical)).toEqual(date);
  });

  test("fromCanonical(toCanonical(d)) equals d for generated dates", () => {
    const generator = createGenerator(42);
    for (let run = 0; run < 5000; run += 1) {
      const date = randomDate(generator, randomStoredPoint);
      const canonical = toCanonical(date);
      expect(fromCanonical(canonical)).toStrictEqual(date);
      expect(toCanonical(fromCanonical(canonical))).toBe(canonical);
    }
  });

  test("text-only dates survive whatever they contain", () => {
    for (const text of TEXTS) {
      const date: HistoricalDate = { kind: "text", text };
      expect(fromCanonical(toCanonical(date))).toStrictEqual(date);
    }
  });

  test("phrases may contain parentheses", () => {
    const date: HistoricalDate = {
      date: point(1850),
      kind: "point",
      phrase: "Kirchenbuch (Band 3) S. 12",
      qualifier: "ABOUT",
    };
    expect(toCanonical(date)).toBe("ABT 1850 (Kirchenbuch (Band 3) S. 12)");
    expect(fromCanonical(toCanonical(date))).toStrictEqual(date);
  });

  test("a value that is not canonical becomes text", () => {
    for (const value of [
      "um 1750",
      "abt 1750",
      "ABT",
      "12 MRZ 1743",
      "JULIAN",
      "BET 1800",
      "1850(x)",
      "1850 (x",
      "13 VEND 3",
      "",
    ]) {
      expect(fromCanonical(value)).toEqual({ kind: "text", text: value });
    }
  });

  test("fields the grammar cannot place are dropped", () => {
    expect(
      toCanonical({
        date: { calendar: "GREGORIAN", day: 5, year: 1743 },
        kind: "point",
        qualifier: "EXACT",
      })
    ).toBe("1743");
    expect(
      toCanonical({
        date: { calendar: "GREGORIAN", day: 5, month: 14, year: 1743 },
        kind: "point",
        qualifier: "EXACT",
      })
    ).toBe("1743");
  });
});
