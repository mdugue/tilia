import { describe, expect, test } from "bun:test";

import { colognePhonetic } from "../cologne";
import { phoneticKeys } from "../index";
import { normalizeName } from "../normalize";
import { soundex } from "../soundex";

/** Reference values of the US National Archives rules and Knuth, TAOCP 3. */
const SOUNDEX_CASES: readonly (readonly [string, string])[] = [
  ["Robert", "R163"],
  ["Rupert", "R163"],
  ["Rubin", "R150"],
  ["Washington", "W252"],
  ["Lee", "L000"],
  ["Gutierrez", "G362"],
  ["Jackson", "J250"],
  ["Euler", "E460"],
  ["Ellery", "E460"],
  ["Gauss", "G200"],
  ["Ghosh", "G200"],
  ["Hilbert", "H416"],
  ["Heilbronn", "H416"],
  ["Knuth", "K530"],
  ["Kant", "K530"],
  ["Lloyd", "L300"],
  ["Ladd", "L300"],
  ["Lukasiewicz", "L222"],
  ["Lissajous", "L222"],
  ["Honeyman", "H555"],
  // Same code next to each other, also for the first letter: coded once.
  ["Pfister", "P236"],
  ["Schmidt", "S530"],
  ["Scott", "S300"],
  // A vowel separates equal codes, H and W do not.
  ["Tymczak", "T522"],
  ["Ashcraft", "A261"],
  ["Ashcroft", "A261"],
  ["Burroughs", "B620"],
  ["Burrows", "B620"],
  ["Sachs", "S200"],
  // Prefixes, punctuation and case are ignored.
  ["VanDeusen", "V532"],
  ["van Deusen", "V532"],
  ["O'Hara", "O600"],
  ["DeLaCruz", "D426"],
  ["ROBERT", "R163"],
  // German convention: ä -> a, ö -> o, ü -> u, ß -> ss; other diacritics go.
  ["Müller", "M460"],
  ["Muller", "M460"],
  ["Weiß", "W200"],
  ["Weiss", "W200"],
  ["Jürgen", "J625"],
  ["Österreicher", "O236"],
  ["Ägidius", "A232"],
  ["Dvořák", "D162"],
  ["Łukasiewicz", "L222"],
  // Nothing to code.
  ["", ""],
  ["  ", ""],
  ["123 - ?", ""],
];

/** Reference values of the published table and its usual test vectors. */
const COLOGNE_CASES: readonly (readonly [string, string])[] = [
  ["Müller-Lüdenscheidt", "65752682"],
  ["Wikipedia", "3412"],
  ["Breschnew", "17863"],
  ["Meier", "67"],
  ["Maier", "67"],
  ["Meyer", "67"],
  ["Mayer", "67"],
  ["Mayr", "67"],
  ["Müller", "657"],
  ["Mueller", "657"],
  ["Schmidt", "862"],
  ["Schmitt", "862"],
  ["Schneider", "8627"],
  ["Fischer", "387"],
  ["Weber", "317"],
  ["Wagner", "3467"],
  ["Becker", "147"],
  ["Hoffmann", "0366"],
  ["Schäfer", "837"],
  ["Schaefer", "837"],
  ["Peter", "127"],
  ["Hamburg", "06174"],
  ["Hannover", "0637"],
  ["Mönchengladbach", "664645214"],
  ["Holzbau", "0581"],
  ["Eberhard", "01772"],
  ["Eberhardt", "01772"],
  ["Heithabu", "021"],
  // P before H is 3.
  ["Pharma", "376"],
  ["Philipp", "351"],
  // D and T before C, S, Z are 8.
  ["Deutsch", "28"],
  ["Deutz", "28"],
  ["Matsch", "68"],
  ["Matz", "68"],
  ["Arbeitsamt", "071862"],
  ["Christstollen", "478256"],
  // Initial C: 4 before A, H, K, L, O, Q, R, U, X, otherwise 8.
  ["Cäsar", "487"],
  ["Clemens", "45668"],
  ["Christ", "4782"],
  ["Celle", "85"],
  ["Czerny", "876"],
  // Inner C: 8 after S and Z, 4 before A, H, K, O, Q, U, X, otherwise 8.
  ["Zacharias", "8478"],
  ["Scholz", "858"],
  ["Becke", "14"],
  ["Lucie", "58"],
  ["Aclemens", "085668"],
  // X is 48, but 8 after C, K, Q.
  ["Xanthippe", "48621"],
  ["Max", "648"],
  ["Luxemburg", "5486174"],
  ["Akx", "048"],
  // Umlauts are vowels, ß is S; other diacritics are dropped.
  ["Weiß", "38"],
  ["Weiss", "38"],
  ["Strauß", "8278"],
  ["Über", "017"],
  ["René", "76"],
  ["  o'Brien ", "0176"],
  // Nothing to code.
  ["", ""],
  ["12-3", ""],
];

describe("soundex", () => {
  test.each(SOUNDEX_CASES)("%p -> %p", (name, code) => {
    expect(soundex(name)).toBe(code);
  });

  test("always a letter and three digits", () => {
    for (const [name] of [...SOUNDEX_CASES, ...COLOGNE_CASES]) {
      expect(soundex(name)).toMatch(/^(?:[A-Z]\d{3})?$/u);
    }
  });
});

describe("colognePhonetic", () => {
  test.each(COLOGNE_CASES)("%p -> %p", (name, code) => {
    expect(colognePhonetic(name)).toBe(code);
  });

  test("digits only, and no zero after the first position", () => {
    for (const [name] of [...SOUNDEX_CASES, ...COLOGNE_CASES]) {
      const code = colognePhonetic(name);
      expect(code).toMatch(/^\d*$/u);
      expect(code.slice(1)).not.toContain("0");
    }
  });

  test("duplicates collapse before zeros are dropped", () => {
    // S-S-vowels-S: 5 0 8 8 0 0 0 0 8 -> 5 0 8 0 8 -> 588.
    expect(colognePhonetic("Lissajous")).toBe("588");
  });

  test("ignores case", () => {
    expect(colognePhonetic("MÜLLER-LÜDENSCHEIDT")).toBe("65752682");
    expect(colognePhonetic("müller lüdenscheidt")).toBe("65752682");
  });
});

describe("normalizeName", () => {
  test.each([
    ["Müller", "muller"],
    ["  Müller-Lüdenscheidt ", "muller ludenscheidt"],
    ["Weiß", "weiss"],
    ["O'Hara", "o hara"],
    ["von  der\tHeide", "von der heide"],
    ["Dvořák, Antonín", "dvorak antonin"],
    ["Łukasiewicz", "lukasiewicz"],
    ["Søren Æbelø", "soren aebelo"],
    ["Karl 3.", "karl 3"],
    ["", ""],
    [" - ", ""],
  ])("%p -> %p", (name, normalized) => {
    expect(normalizeName(name)).toBe(normalized);
  });
});

describe("phoneticKeys", () => {
  test("both codes", () => {
    expect(phoneticKeys("Müller")).toEqual({ cologne: "657", soundex: "M460" });
  });

  test("null without letters", () => {
    const none = { cologne: null, soundex: null };
    expect(phoneticKeys(null)).toEqual(none);
    expect(phoneticKeys(undefined)).toEqual(none);
    expect(phoneticKeys("")).toEqual(none);
    expect(phoneticKeys(" 12 ")).toEqual(none);
  });
});
