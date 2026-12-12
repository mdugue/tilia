import { describe, expect, test } from "bun:test";

import { DEMO_PERSONS, SABINE_ANCESTORS, isDemoKey } from "../demo-family";
import type { DemoPerson, YearQualifier } from "../demo-family";

/**
 * The site has no packages, so it keeps the few facts of the demo family
 * it draws in `demo-family.ts`. These tests read the demo of the app
 * (`packages/core/src/demo/demo.ts`) as text and hold every fact against it.
 */

const DEMO = new URL(
  "../../../../packages/core/src/demo/demo.ts",
  import.meta.url
);

const QUALIFIERS: Record<string, YearQualifier> = {
  errechnet: "calculated",
  geschätzt: "estimated",
  nach: "after",
  um: "about",
  vor: "before",
};

const YEAR = /(?<year>\d{4})$/u;
const BETWEEN = /^zwischen (?<from>\d{4}) und (?<to>\d{4})$/u;

/** The object of one person in the demo's list, as text. */
const seedOf = (source: string, key: string): string => {
  const at = source.indexOf(`key: "${key}",`);
  const start = source.lastIndexOf("\n  {\n", at);
  const end = source.indexOf("\n  },", at);
  return source.slice(start, end);
};

const field = (seed: string, name: string): string | undefined =>
  new RegExp(`\\n    ${name}: "(?<value>[^"]*)"`, "u").exec(seed)?.groups
    ?.value;

/** "um 1702" → { year: 1702, qualifier: "about" }. */
const yearOf = (
  date: string | undefined
): { from?: number; qualifier?: YearQualifier; year?: number } => {
  if (!date) {
    return {};
  }
  const between = BETWEEN.exec(date);
  if (between?.groups) {
    return {
      from: Number(between.groups.from),
      year: Number(between.groups.to),
    };
  }
  const word = date.split(" ")[0] ?? "";
  return {
    qualifier: QUALIFIERS[word],
    year: Number(YEAR.exec(date)?.groups?.year),
  };
};

const source = await Bun.file(DEMO).text();

describe("the demo family of the lexicon", () => {
  test.each(Object.keys(DEMO_PERSONS).filter(isDemoKey))(
    "%s is in the demo as written",
    (key) => {
      const person: DemoPerson = DEMO_PERSONS[key];
      const seed = seedOf(source, key);
      expect(seed).toContain(`key: "${key}"`);
      expect(person.given).toBe(field(seed, "given") ?? "");
      expect(person.surname).toBe(field(seed, "surname") ?? "");
      expect(field(seed, "sex")).toBe(person.sex);
      expect(person.call).toBe(field(seed, "call"));
      const born = yearOf(field(seed, "born"));
      expect(person.born).toBe(born.year);
      expect(person.bornQ).toBe(born.qualifier);
      const died = yearOf(field(seed, "died"));
      expect(person.died).toBe(died.year);
      expect(person.diedQ).toBe(died.qualifier);
      expect(person.diedFrom).toBe(died.from);
    }
  );

  test("Sabine's ahnentafel follows the parents of each number", () => {
    // Father 2n, mother 2n + 1: every known parent is of the right sex.
    for (const [number, key] of Object.entries(SABINE_ANCESTORS)) {
      if (Number(number) > 1) {
        expect(DEMO_PERSONS[key].sex).toBe(
          Number(number) % 2 === 0 ? "M" : "F"
        );
      }
    }
    expect(SABINE_ANCESTORS[1]).toBe("sw");
    expect(SABINE_ANCESTORS[838]).toBe(SABINE_ANCESTORS[832]);
  });
});
