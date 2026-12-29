import { describe, expect, test } from "bun:test";

import { glossaryDe } from "../content/glossary-de";
import { glossaryEn } from "../content/glossary-en";
import { glossaryEs } from "../content/glossary-es";
import { glossaryFr } from "../content/glossary-fr";
import { glossaryPt } from "../content/glossary-pt";
import { COMPANION_IDS, GLOSSARY_IDS } from "../content/types";
import { gedcomDate, parseFuzzy, sortRange } from "../fuzzy-date";
import { kekuleTree, kekuleWay } from "../kekule-tree";
import { isDirectLine, kinDegree, kinTermDe, kinTermEn } from "../kinship";
import { glossParts, glossPlain } from "../pages/companion-kit";
import { hasCompanion } from "../pages/glossary-companions";
import { soundCode, soundSteps } from "../phonetic";
import { WIDGET_VIEWS, urWordDe, urWordEn, widgetView } from "../widgets";
import type { WidgetName } from "../widgets";

const WIDGET_NAMES: readonly WidgetName[] = [
  "dates",
  "doubling",
  "kekule",
  "kinship",
  "names",
  "register",
  "school",
  "sources",
  "urahn",
];

describe("Kölner Phonetik", () => {
  // The codes of `colognePhonetic` in packages/core for the same names.
  test.each([
    ["Lindner", "56267"],
    ["Lindtner", "56267"],
    ["Meier", "67"],
    ["Mayr", "67"],
    ["Krause", "478"],
    ["Hoffmann", "0366"],
    ["Brandt", "1762"],
    ["Müller", "657"],
    ["Schmidt", "862"],
    ["Xaver", "4837"],
    ["Chemnitz", "468"],
    ["Pietsch", "18"],
  ])("%s is %s, as in the app", (name, code) => {
    expect(soundCode(name)).toBe(code);
  });

  test("shows a digit for every letter", () => {
    expect(soundSteps("Wolf").map(([letter]) => letter)).toEqual([
      "w",
      "o",
      "l",
      "f",
    ]);
  });
});

describe("kinship terms", () => {
  // As tree-utile, which the app uses, names them.
  test.each([
    [2, 2, "F", "Cousine", "first cousin"],
    [3, 1, "M", "Großonkel", "great-uncle"],
    [2, 3, "M", "Neffe 2. Grades", "first cousin once removed"],
    [3, 0, "F", "Urgroßmutter", "great-grandmother"],
    [4, 0, "F", "Ururgroßmutter", "great-great-grandmother"],
    [5, 1, "M", "Ururgroßonkel", "3rd great-uncle"],
    [0, 4, "M", "Ururenkel", "great-great-grandson"],
    [5, 0, "M", "3×-Urgroßvater", "3rd great-grandfather"],
    [1, 1, "M", "Bruder", "brother"],
    [0, 2, "F", "Enkelin", "granddaughter"],
    [3, 3, "F", "Cousine 2. Grades", "second cousin"],
    [1, 2, "F", "Nichte", "niece"],
  ] as const)("up %i, down %i (%s)", (up, down, sex, de, en) => {
    expect(kinTermDe({ down, up }, sex)).toBe(de);
    expect(kinTermEn({ down, up }, sex)).toBe(en);
  });

  test("counts degrees as § 1589 BGB does", () => {
    expect(kinDegree({ down: 2, up: 2 })).toBe(4);
    expect(isDirectLine({ down: 0, up: 3 })).toBe(true);
    expect(isDirectLine({ down: 1, up: 3 })).toBe(false);
  });
});

describe("approximate dates", () => {
  test.each([
    ["um 1702", "ABT 1702"],
    ["vor 3. Mai 1768", "BEF 3 MAY 1768"],
    ["vor dem 3. Mai 1768", "BEF 3 MAY 1768"],
    ["nach dem 3. Mai 1768", "AFT 3 MAY 1768"],
    ["zwischen 1740 und 1742", "BET 1740 AND 1742"],
    ["errechnet 1706", "CAL 1706"],
    ["nach 1788", "AFT 1788"],
    ["about 1702", "ABT 1702"],
    ["before 3 May 1768", "BEF 3 MAY 1768"],
    ["14.2.1730", "14 FEB 1730"],
    ["hacia 1702", "ABT 1702"],
    ["antes del 3 de mayo de 1768", "BEF 3 MAY 1768"],
    ["entre 1740 y 1742", "BET 1740 AND 1742"],
    ["avant le 3 mai 1768", "BEF 3 MAY 1768"],
    ["calculée 1706", "CAL 1706"],
    ["1er mai 1768", "1 MAY 1768"],
    ["por volta de 1702", "ABT 1702"],
    ["depois de 1788", "AFT 1788"],
    ["de 1740 a 1742", "FROM 1740 TO 1742"],
  ])("%s is %s in GEDCOM", (input, gedcom) => {
    const date = parseFuzzy(input);
    expect(date).not.toBeNull();
    expect(date && gedcomDate(date)).toBe(gedcom);
  });

  test("sorts like the app: the year itself, 25 years open before", () => {
    const about = parseFuzzy("um 1702");
    expect(about && sortRange(about)).toEqual({
      max: { day: 31, month: 12, year: 1702 },
      min: { day: 1, month: 1, year: 1702 },
    });
    const before = parseFuzzy("vor 3. Mai 1768");
    expect(before && sortRange(before).max).toEqual({
      day: 2,
      month: 5,
      year: 1768,
    });
    expect(before && sortRange(before).min.year).toBe(1743);
  });

  test("writes the days in British English, as the rest of the site", () => {
    const { markup } = widgetView(
      "dates",
      { date: "before 3 May 1768" },
      glossaryEn.widgets.dates,
      "en",
      2026
    );
    expect(markup).toContain("between 4 May 1743 and 2 May 1768");
  });

  test("reads nothing it does not understand", () => {
    expect(parseFuzzy("irgendwann")).toBeNull();
  });
});

describe("the Kekulé tree", () => {
  test("goes from 1 out to the number", () => {
    expect(kekuleWay(27)).toEqual([1, 3, 6, 13, 27]);
  });

  const texts = {
    father: "Vater",
    mother: "Mutter",
    person: "Person",
    skipped: "… {count} …",
  };

  test("draws a pair per generation with names from the demo family", () => {
    const { markup } = kekuleTree(27, texts);
    expect(markup).toContain("Ida Marie Hoffmann");
    expect(markup.match(/fig-mark/gu)).toHaveLength(1);
    expect(markup).toContain('data-generations="5"');
  });

  test("leaves out the middle of a long way", () => {
    expect(kekuleTree(5000, texts).markup).toContain("… 5 …");
  });
});

describe("the companions", () => {
  test("words of a source explain themselves", () => {
    expect(glossParts("a [[b|c]] d")).toEqual([
      "a ",
      { meaning: "c", word: "b" },
      " d",
    ]);
    expect(glossPlain("a [[b|c]] d")).toBe("a b d");
  });

  test("almost every term has one", () => {
    const without = GLOSSARY_IDS.filter((id) => !hasCompanion(id));
    expect(without.length).toBeLessThanOrEqual(10);
  });

  test("a source reads the same in German and English, only its glosses differ", () => {
    for (const id of COMPANION_IDS) {
      const de = glossaryDe.companions[id].text ?? "";
      const en = glossaryEn.companions[id].text ?? "";
      expect(glossPlain(en)).toBe(glossPlain(de));
    }
  });

  test("great-greats are written out in both languages", () => {
    expect(urWordDe(5)).toBe("Urururgroßeltern");
    expect(urWordEn(5)).toBe("great-great-great-grandparents");
  });

  test.each([
    ["de", glossaryDe, "Vor einer Generation,"],
    ["en", glossaryEn, "One generation back,"],
    ["es", glossaryEs, "Una generación atrás,"],
    ["fr", glossaryFr, "Une génération en arrière,"],
    ["pt", glossaryPt, "Uma geração atrás,"],
  ] as const)(
    "one generation is not counted as several (%s)",
    (locale, glossary, start) => {
      const answer = (generations: string): string =>
        widgetView(
          "doubling",
          { generations },
          glossary.widgets.doubling,
          locale,
          2026
        ).markup;
      expect(answer("1")).toContain(`${start} `);
      expect(answer("2")).not.toContain(start);
    }
  );

  test("every widget answers its first example", () => {
    expect<string[]>(WIDGET_NAMES.toSorted()).toEqual(
      Object.keys(WIDGET_VIEWS).toSorted()
    );
    for (const name of WIDGET_NAMES) {
      const texts = glossaryDe.widgets[name];
      const values = texts.form.chips?.[0]?.values ?? {};
      const { markup } = widgetView(
        name,
        { generations: "5", ...values },
        { ...glossaryDe.calculators.kekule, ...texts },
        "de",
        2026
      );
      expect(markup).toContain("<output");
      expect(markup).not.toContain("undefined");
    }
  });
});
