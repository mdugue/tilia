import { describe, expect, test } from "bun:test";

import {
  i18n,
  initI18n,
  loadBundle,
  LOCALE_NAMES,
  LOCALES,
  NAMESPACES,
  setLocale,
  SOURCE_LOCALE,
} from "..";
import type { Locale } from "..";
import { loadTexts, testTexts } from "./text-rules";

/**
 * Keys whose placeholders differ from German on purpose: Romance languages
 * write centuries in Roman numerals ("siglo XVIII"), and count far
 * generations by number where German says "3×-Urgroßeltern".
 */
const OWN_PLACEHOLDERS = new Set([
  "registers:filters.years.century",
  "poster:rows.upMore",
  "poster:rows.downMore",
]);

const texts = await loadTexts(loadBundle);

const textsOf = (locale: Locale): Map<string, string> =>
  texts.get(locale) ?? new Map<string, string>();

const namespacesOf = (locale: Locale): Set<string> =>
  new Set(
    [...textsOf(locale).keys()].map((key) => key.slice(0, key.indexOf(":")))
  );

describe("locales", () => {
  test("every language has a name of its own", () => {
    for (const locale of LOCALES) {
      expect(LOCALE_NAMES[locale].trim()).not.toBe("");
    }
  });

  testTexts(texts, OWN_PLACEHOLDERS);

  test("every language fills every namespace", () => {
    for (const locale of LOCALES) {
      expect(namespacesOf(locale)).toEqual(new Set(NAMESPACES));
    }
  });
});

describe("switching the language", () => {
  test("loads each language on demand and picks its plural form", async () => {
    await initI18n(SOURCE_LOCALE);
    for (const locale of LOCALES) {
      // oxlint-disable-next-line no-await-in-loop -- one language at a time
      await setLocale(locale);
      expect(i18n.language).toBe(locale);
      const own = textsOf(locale);
      expect(i18n.t("persons:timeline.sourceCount", { count: 1 })).toBe(
        (own.get("persons:timeline.sourceCount_one") ?? "").replace(
          "{{count}}",
          "1"
        )
      );
      // A million is "many" in the Romance languages; that falls to "other".
      expect(i18n.t("persons:timeline.sourceCount", { count: 1_000_000 })).toBe(
        (own.get("persons:timeline.sourceCount_other") ?? "").replace(
          "{{count}}",
          "1000000"
        )
      );
    }
  });

  test("the language chosen last wins over one that loads longer", async () => {
    await initI18n("de");
    i18n.removeResourceBundle("fr", "common");
    await Promise.all([setLocale("fr"), setLocale("de")]);
    expect(i18n.language).toBe("de");
  });
});
