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
import type { Locale, Messages } from "..";

const PLURAL_SUFFIX =
  /(?<ordinal>_ordinal)?_(?<category>zero|one|two|few|many|other)$/u;
const PLACEHOLDER = /\{\{\s*(?<name>\w+)\s*\}\}/gu;
const NESTED_QUOTE = /"[^"]*"/u;
/** A dash set off by spaces: write a comma, a colon or two sentences. */
const SPACED_DASH = /\s[–—]\s/u;
/** Only German sets the ellipsis off with a space ("Suchen …"). */
const LOOSE_ELLIPSIS = /\s…/u;
/** French puts a no-break space before : ; ? ! and inside « ». */
const FRENCH_SPACING = /(?<![\u00A0\u202F])[:;?!»]|«(?![\u00A0\u202F])/u;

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

/** Flattens to `path.to.key` → text. */
const flatten = (
  tree: Messages,
  prefix: string,
  out: Map<string, string>
): Map<string, string> => {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      out.set(path, value);
    } else {
      flatten(value, path, out);
    }
  }
  return out;
};

/** Flattens a bundle to `namespace:path.to.key` → text. */
const collect = (bundle: Record<string, Messages>): Map<string, string> => {
  const out = new Map<string, string>();
  for (const [namespace, tree] of Object.entries(bundle)) {
    for (const [path, text] of flatten(tree, "", new Map())) {
      out.set(`${namespace}:${path}`, text);
    }
  }
  return out;
};

const baseKey = (key: string): string => key.replace(PLURAL_SUFFIX, "");

const PLAIN = "plain";

/**
 * Base key → the forms it is written in: `plain`, a plural category, or an
 * ordinal one as `ordinal:few`.
 */
const forms = (texts: Map<string, string>): Map<string, Set<string>> => {
  const out = new Map<string, Set<string>>();
  for (const key of texts.keys()) {
    const groups = PLURAL_SUFFIX.exec(key)?.groups;
    const category = groups?.category ?? PLAIN;
    const form = groups?.ordinal ? `ordinal:${category}` : category;
    const base = baseKey(key);
    out.set(base, (out.get(base) ?? new Set()).add(form));
  }
  return out;
};

/** The plural forms a language has, named as `forms` names them. */
const pluralForms = (locale: Locale): Set<string> => {
  const categories = (type: Intl.PluralRuleType): string[] =>
    new Intl.PluralRules(locale, { type }).resolvedOptions().pluralCategories;
  return new Set([
    ...categories("cardinal"),
    ...categories("ordinal").map((category) => `ordinal:${category}`),
  ]);
};

/** Why a key's forms cannot work, or "" when they can. */
const formProblem = (own: Set<string>, known: Set<string>): string => {
  if (own.has(PLAIN)) {
    // Plain and plural at once: one of the two is never shown.
    return own.size > 1 ? "plain and plural" : "";
  }
  const ordinal = [...own].every((form) => form.startsWith("ordinal:"));
  const required = ordinal ? ["ordinal:other"] : ["one", "other"];
  if (required.some((form) => !own.has(form))) {
    return `needs ${required.join(" and ")}`;
  }
  const foreign = [...own].filter((form) => !known.has(form));
  return foreign.length > 0 ? `unknown form ${foreign.join(", ")}` : "";
};

/**
 * Base key → every placeholder any of its plural forms uses. `count` only
 * picks the form, so a form may leave it out ("un año").
 */
const placeholders = (texts: Map<string, string>): Map<string, string> => {
  const names = new Map<string, Set<string>>();
  for (const [key, text] of texts) {
    const base = baseKey(key);
    const set = names.get(base) ?? new Set<string>();
    for (const match of text.matchAll(PLACEHOLDER)) {
      const name = match.groups?.name ?? "";
      if (name !== "count") {
        set.add(name);
      }
    }
    names.set(base, set);
  }
  return new Map(
    [...names].map(([key, set]) => [key, [...set].toSorted().join(",")])
  );
};

const bundles = new Map<Locale, Map<string, string>>(
  await Promise.all(
    LOCALES.map(
      async (locale) => [locale, collect(await loadBundle(locale))] as const
    )
  )
);

const textsOf = (locale: Locale): Map<string, string> =>
  bundles.get(locale) ?? new Map<string, string>();

const namespacesOf = (locale: Locale): Set<string> =>
  new Set(
    [...textsOf(locale).keys()].map((key) => key.slice(0, key.indexOf(":")))
  );

const source = textsOf(SOURCE_LOCALE);
const sourceForms = forms(source);
const sourcePlaceholders = placeholders(source);
const translated = LOCALES.filter((locale) => locale !== SOURCE_LOCALE);

describe("locales", () => {
  test("every language has a name of its own", () => {
    for (const locale of LOCALES) {
      expect(LOCALE_NAMES[locale].trim()).not.toBe("");
    }
  });

  test.each(translated)("%s defines exactly the German keys", (locale) => {
    const own = forms(textsOf(locale));
    const missing = [...sourceForms.keys()].filter((key) => !own.has(key));
    const unknown = [...own.keys()].filter((key) => !sourceForms.has(key));
    expect({ missing, unknown }).toEqual({ missing: [], unknown: [] });
  });

  test.each(LOCALES)("%s has no empty text", (locale) => {
    const empty = [...textsOf(locale)]
      .filter(([, text]) => text.trim() === "")
      .map(([key]) => key);
    expect(empty).toEqual([]);
  });

  test.each(translated)("%s uses the German placeholders", (locale) => {
    const mismatched = [...placeholders(textsOf(locale))]
      .filter(
        ([key, names]) =>
          !OWN_PLACEHOLDERS.has(key) && sourcePlaceholders.get(key) !== names
      )
      .map(([key]) => key);
    expect(mismatched).toEqual([]);
  });

  test.each(LOCALES)("%s writes plurals in forms it has", (locale) => {
    const known = pluralForms(locale);
    const wrong = [...forms(textsOf(locale))]
      .map(([key, own]) => [key, formProblem(own, known)] as const)
      .filter(([, problem]) => problem !== "")
      .map(([key, problem]) => `${key}: ${problem}`);
    expect(wrong).toEqual([]);
  });

  test.each(LOCALES)("%s keeps straight quotes out of its texts", (locale) => {
    const quoted = [...textsOf(locale)]
      .filter(([, text]) => NESTED_QUOTE.test(text))
      .map(([key]) => key);
    expect(quoted).toEqual([]);
  });

  test.each(LOCALES)("%s has no dash set off by spaces", (locale) => {
    const dashed = [...textsOf(locale)]
      .filter(([, text]) => SPACED_DASH.test(text))
      .map(([key]) => key);
    expect(dashed).toEqual([]);
  });

  test.each(translated)("%s keeps the ellipsis next to its word", (locale) => {
    const loose = [...textsOf(locale)]
      .filter(([, text]) => LOOSE_ELLIPSIS.test(text))
      .map(([key]) => key);
    expect(loose).toEqual([]);
  });

  test("French sets its punctuation off with no-break spaces", () => {
    const bare = [...textsOf("fr")]
      .filter(([, text]) => FRENCH_SPACING.test(text))
      .map(([key]) => key);
    expect(bare).toEqual([]);
  });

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
      const texts = textsOf(locale);
      expect(i18n.t("persons:timeline.sourceCount", { count: 1 })).toBe(
        (texts.get("persons:timeline.sourceCount_one") ?? "").replace(
          "{{count}}",
          "1"
        )
      );
      // A million is "many" in the Romance languages; that falls to "other".
      expect(i18n.t("persons:timeline.sourceCount", { count: 1_000_000 })).toBe(
        (texts.get("persons:timeline.sourceCount_other") ?? "").replace(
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
