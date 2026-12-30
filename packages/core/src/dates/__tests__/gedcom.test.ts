import { describe, expect, test } from "bun:test";

import { fromCanonical } from "../canonical";
import { fromGedcom, toGedcom } from "../gedcom";
import { createGenerator, randomDate } from "./generators";

/** Canonical date, GEDCOM 5.5.1 result, GEDCOM 7.0 result. */
const CASES: readonly (readonly [
  string,
  { value: string; phrase?: string },
  { value: string; phrase?: string },
])[] = [
  [
    "ABT 12 MAR 1743",
    { value: "ABT 12 MAR 1743" },
    { value: "ABT 12 MAR 1743" },
  ],
  [
    "JULIAN 5 OCT 1582",
    { value: "@#DJULIAN@ 5 OCT 1582" },
    { value: "JULIAN 5 OCT 1582" },
  ],
  [
    "BET JULIAN 1 JAN 1700 AND 1705",
    { value: "BET @#DJULIAN@ 1 JAN 1700 AND 1705" },
    { value: "BET JULIAN 1 JAN 1700 AND 1705" },
  ],
  [
    "FRENCH_R 13 VEND 3",
    { value: "@#DFRENCH R@ 13 VEND 3" },
    { value: "FRENCH_R 13 VEND 3" },
  ],
  [
    "HEBREW 13 TSH 5600",
    { value: "@#DHEBREW@ 13 TSH 5600" },
    { value: "HEBREW 13 TSH 5600" },
  ],
  ["15 MAR 44 BCE", { value: "15 MAR 44 B.C." }, { value: "15 MAR 44 BCE" }],
  [
    "FROM 1900 TO 1910",
    { value: "FROM 1900 TO 1910" },
    { value: "FROM 1900 TO 1910" },
  ],
  ["TO 1910", { value: "TO 1910" }, { value: "TO 1910" }],
  [
    "1850 (laut Grabstein)",
    { value: "INT 1850 (laut Grabstein)" },
    { phrase: "laut Grabstein", value: "1850" },
  ],
  [
    "ABT 1850 (laut Grabstein)",
    { phrase: "laut Grabstein", value: "ABT 1850" },
    { phrase: "laut Grabstein", value: "ABT 1850" },
  ],
  [
    "(kurz nach Ostern)",
    { value: "(kurz nach Ostern)" },
    { phrase: "kurz nach Ostern", value: "" },
  ],
  [
    "11 FEB 1731/32",
    { value: "11 FEB 1731/32" },
    { phrase: "11 FEB 1731/32", value: "11 FEB 1732" },
  ],
  [
    "11 FEB 1731/32 (Old Style)",
    { value: "INT 11 FEB 1731/32 (Old Style)" },
    { phrase: "11 FEB 1731/32 (Old Style)", value: "11 FEB 1732" },
  ],
  ["FROM TO (unklar)", { value: "(unklar)" }, { phrase: "unklar", value: "" }],
];

describe("toGedcom", () => {
  test.each(CASES)("%p", (canonical, gedcom551, gedcom7) => {
    const date = fromCanonical(canonical);
    expect(toGedcom(date, "5.5.1")).toEqual(gedcom551);
    expect(toGedcom(date, "7.0")).toEqual(gedcom7);
  });
});

describe("fromGedcom", () => {
  test("empty values", () => {
    expect(fromGedcom("")).toBeNull();
    expect(fromGedcom("  ", " ")).toBeNull();
    expect(fromGedcom("", "kurz nach Ostern")).toEqual({
      kind: "text",
      text: "kurz nach Ostern",
    });
  });

  test("both dialects, leniently", () => {
    const julian = fromCanonical("JULIAN 5 OCT 1582");
    expect(fromGedcom("@#DJULIAN@ 5 OCT 1582")).toEqual(julian);
    expect(fromGedcom("JULIAN 5 OCT 1582")).toEqual(julian);
    expect(fromGedcom("  julian  5 oct 1582 ")).toEqual(julian);
    expect(fromGedcom("@#DJULIAN@5 OCT 1582")).toEqual(julian);
    expect(fromGedcom("15 mar 44 b.c.")).toEqual(
      fromCanonical("15 MAR 44 BCE")
    );
    expect(fromGedcom("15 MAR 44 BCE")).toEqual(fromCanonical("15 MAR 44 BCE"));
    expect(fromGedcom("bet 1800 and 1810")).toEqual(
      fromCanonical("BET 1800 AND 1810")
    );
  });

  test("a month of the first years stays one", () => {
    expect(fromGedcom("MAY 5")).toEqual(fromCanonical("MAY 5"));
    expect(fromGedcom("may 5")).toEqual(fromCanonical("MAY 5"));
    expect(fromGedcom("INT MAY 5 (sic)")).toEqual(fromCanonical("MAY 5 (sic)"));
  });

  test("a month written as a number is read, not taken for a second year", () => {
    expect(fromGedcom("12/1850")).toEqual(fromCanonical("DEC 1850"));
    expect(fromGedcom("5/1900")).toEqual(fromCanonical("MAY 1900"));
    expect(fromGedcom("BET 3/1850 AND 5/1850")).toEqual(
      fromCanonical("BET MAR 1850 AND MAY 1850")
    );
    expect(fromGedcom("11 FEB 1731/32")).toEqual(
      fromCanonical("11 FEB 1731/32")
    );
  });

  test("what no calendar has stays as it was written", () => {
    for (const text of ["35 MAY 1900", "0 MAY 1900", "18500"]) {
      expect(fromGedcom(text)).toEqual({ kind: "text", text });
    }
  });

  test("phrases", () => {
    const interpreted = fromCanonical("1850 (laut Grabstein)");
    expect(fromGedcom("INT 1850 (laut Grabstein)")).toEqual(interpreted);
    expect(fromGedcom("1850", "laut Grabstein")).toEqual(interpreted);
    expect(fromGedcom("(kurz nach Ostern)")).toEqual({
      kind: "text",
      text: "kurz nach Ostern",
    });
    expect(fromGedcom("Ostern 1850", "unsicher")).toEqual({
      kind: "text",
      text: "Ostern 1850 (unsicher)",
    });
  });

  test("the dual-year phrase of GEDCOM 7 restores the dual year", () => {
    const dual = fromCanonical("11 FEB 1731/32");
    expect(fromGedcom("11 FEB 1732", "11 FEB 1731/32")).toEqual(dual);
    // Any other phrase is just a phrase.
    expect(fromGedcom("11 FEB 1732", "11 FEB 1730/31")).toEqual(
      fromCanonical("11 FEB 1732 (11 FEB 1730/31)")
    );
  });

  test("round trip through both versions for generated dates", () => {
    const generator = createGenerator(23);
    for (let run = 0; run < 3000; run += 1) {
      const date = randomDate(generator);
      for (const version of ["5.5.1", "7.0"] as const) {
        const { value, phrase } = toGedcom(date, version);
        expect(fromGedcom(value, phrase)).toEqual(date);
      }
    }
  });
});
