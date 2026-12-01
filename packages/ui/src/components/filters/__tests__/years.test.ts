import { describe, expect, test } from "bun:test";

import {
  centuryCounts,
  parseYearQuery,
  spanOf,
  yearBounds,
  yearBuckets,
} from "../years";

describe("parseYearQuery", () => {
  test.each([
    ["1850", { from: 1850, op: "between", to: 1850 }],
    ["1800-1850", { from: 1800, op: "between", to: 1850 }],
    ["1850 – 1800", { from: 1800, op: "between", to: 1850 }],
    ["von 1800 bis 1850", { from: 1800, op: "between", to: 1850 }],
    ["between 1800 and 1850", { from: 1800, op: "between", to: 1850 }],
    ["vor 1750", { from: 1750, op: "before", to: null }],
    ["<1750", { from: 1750, op: "before", to: null }],
    ["bis 1750", { from: null, op: "between", to: 1750 }],
    ["Nach 1900", { from: 1900, op: "after", to: null }],
    ["ab 1900", { from: 1900, op: "between", to: null }],
    ["since 1900", { from: 1900, op: "between", to: null }],
    ["um 1820", { from: 1815, op: "between", to: 1825 }],
    ["ca. 1820", { from: 1815, op: "between", to: 1825 }],
    ["1840er", { from: 1840, op: "between", to: 1849 }],
    ["1840s", { from: 1840, op: "between", to: 1849 }],
    ["18. Jh.", { from: 1700, op: "between", to: 1799 }],
    ["18 jahrhundert", { from: 1700, op: "between", to: 1799 }],
    ["19th century", { from: 1800, op: "between", to: 1899 }],
    ["de 1800 a 1850", { from: 1800, op: "between", to: 1850 }],
    ["entre 1800 y 1850", { from: 1800, op: "between", to: 1850 }],
    ["de 1800 à 1850", { from: 1800, op: "between", to: 1850 }],
    ["antes de 1750", { from: 1750, op: "before", to: null }],
    ["avant 1750", { from: 1750, op: "before", to: null }],
    ["hasta 1750", { from: null, op: "between", to: 1750 }],
    ["jusqu’en 1750", { from: null, op: "between", to: 1750 }],
    ["até 1750", { from: null, op: "between", to: 1750 }],
    ["después de 1900", { from: 1900, op: "after", to: null }],
    ["après 1900", { from: 1900, op: "after", to: null }],
    ["depois de 1900", { from: 1900, op: "after", to: null }],
    ["desde 1900", { from: 1900, op: "between", to: null }],
    ["depuis 1900", { from: 1900, op: "between", to: null }],
    ["a partir de 1900", { from: 1900, op: "between", to: null }],
    ["hacia 1820", { from: 1815, op: "between", to: 1825 }],
    ["vers 1820", { from: 1815, op: "between", to: 1825 }],
    ["cerca de 1820", { from: 1815, op: "between", to: 1825 }],
    ["años 1840", { from: 1840, op: "between", to: 1849 }],
    ["années 1840", { from: 1840, op: "between", to: 1849 }],
    ["década de 1840", { from: 1840, op: "between", to: 1849 }],
    ["siglo XVIII", { from: 1700, op: "between", to: 1799 }],
    ["s. XVIII", { from: 1700, op: "between", to: 1799 }],
    ["XVIIIe siècle", { from: 1700, op: "between", to: 1799 }],
    ["18e s.", { from: 1700, op: "between", to: 1799 }],
    ["século XIX", { from: 1800, op: "between", to: 1899 }],
    ["séc. XIX", { from: 1800, op: "between", to: 1899 }],
  ] as const)("%s", (text, expected) => {
    expect(parseYearQuery(text)).toEqual(expected);
  });

  test("unfinished or foreign text means nothing yet", () => {
    for (const text of ["", "18", "185", "vor", "Hartmann", "1800-"]) {
      expect(parseYearQuery(text)).toBeNull();
    }
  });
});

describe("spanOf", () => {
  test("before and after exclude their bound, between includes both", () => {
    expect(spanOf({ from: 1750, op: "before", to: null }).high).toBe(1749);
    expect(spanOf({ from: 1900, op: "after", to: null }).low).toBe(1901);
    expect(spanOf({ from: 1800, op: "between", to: null })).toEqual({
      high: Number.POSITIVE_INFINITY,
      low: 1800,
    });
  });
});

describe("parseYearQuery while typing", () => {
  test("holds back a year that is one digit short", () => {
    expect(parseYearQuery("vor 175", true)).toBeNull();
    expect(parseYearQuery("1800-185 ", true)).toBeNull();
    expect(parseYearQuery("vor 175")).toEqual({
      from: 175,
      op: "before",
      to: null,
    });
  });

  test("lets finished expressions through", () => {
    expect(parseYearQuery("vor 1750", true)).toEqual(
      parseYearQuery("vor 1750")
    );
    expect(parseYearQuery("1800-1850", true)).toEqual(
      parseYearQuery("1800-1850")
    );
    expect(parseYearQuery("840er", true)).toEqual(parseYearQuery("840er"));
    expect(parseYearQuery("9. Jh.", true)).toEqual(parseYearQuery("9. Jh."));
    expect(parseYearQuery("9. Jh.", true)).not.toBeNull();
  });
});

describe("yearBounds", () => {
  test("finds the earliest and latest year, also in a very long list", () => {
    expect(yearBounds([])).toBeNull();
    expect(yearBounds([1850, 1701, 1999])).toEqual({ max: 1999, min: 1701 });
    const many = Array.from({ length: 300_000 }, (_unused, index) => index);
    expect(yearBounds(many)).toEqual({ max: 299_999, min: 0 });
  });
});

describe("yearBuckets", () => {
  test("decades with the gaps kept", () => {
    expect(yearBuckets([1801, 1809, 1835], 40)).toEqual([
      { count: 2, from: 1800, to: 1809 },
      { count: 0, from: 1810, to: 1819 },
      { count: 0, from: 1820, to: 1829 },
      { count: 1, from: 1830, to: 1839 },
    ]);
    expect(yearBuckets([], 40)).toEqual([]);
  });

  test("coarser steps when decades would not fit", () => {
    const buckets = yearBuckets([1600, 1995], 30);
    expect(buckets.length).toBeLessThanOrEqual(30);
    expect(buckets[0]).toEqual({ count: 1, from: 1600, to: 1619 });
    expect(buckets.at(-1)?.count).toBe(1);
  });
});

describe("centuryCounts", () => {
  test("oldest first, with counts", () => {
    expect(centuryCounts([1850, 1701, 1799, 1800])).toEqual([
      { century: 18, count: 2, from: 1700, to: 1799 },
      { century: 19, count: 2, from: 1800, to: 1899 },
    ]);
  });
});
