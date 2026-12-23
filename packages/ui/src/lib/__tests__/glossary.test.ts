import { describe, expect, test } from "bun:test";

import { LOCALES } from "@urahn/core";
import type { Locale } from "@urahn/core";

import de from "../../i18n/locales/de/glossary";
import { websiteUrl } from "../channels";
import { GLOSSARY_ANCHORS, glossaryUrl } from "../glossary";
import type { GlossaryTerm } from "../glossary";

/**
 * The lexicon lives in the site (`apps/site`), which this package cannot
 * import. Its modules are read here at run time, so a term the app explains
 * always has its entry, and a link always lands on it.
 */
const SITE = new URL("../../../../../apps/site/src/", import.meta.url);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isTerm = (key: string): key is GlossaryTerm => key in GLOSSARY_ANCHORS;

const siteModule = async (path: string): Promise<Record<string, unknown>> => {
  const loaded: unknown = await import(new URL(path, SITE).href);
  if (!isRecord(loaded)) {
    throw new Error(`apps/site/src/${path} is no module`);
  }
  return loaded;
};

const siteFunction = (
  module: Record<string, unknown>,
  name: string
): ((...args: string[]) => string) => {
  const found = module[name];
  if (typeof found !== "function") {
    throw new TypeError(`The site has no function ${name}`);
  }
  return (...args) => String(Reflect.apply(found, undefined, args));
};

const termAnchor = siteFunction(await siteModule("glossary.ts"), "termAnchor");
const pagePath = siteFunction(await siteModule("routes.ts"), "pagePath");
/** The lexicon of each language: `glossaryDe` of `glossary-de.ts`. */
const glossaries = new Map(
  await Promise.all(
    LOCALES.map(async (locale): Promise<[Locale, unknown]> => {
      const module = await siteModule(`content/glossary-${locale}.ts`);
      const name = `glossary${locale.charAt(0).toUpperCase()}${locale.slice(1)}`;
      return [locale, module[name]];
    })
  )
);

/** The name of a term on one of the lexicon's pages, `null` without it. */
const siteTerm = (locale: Locale, id: string): string | null => {
  const glossary = glossaries.get(locale);
  const terms = isRecord(glossary) ? glossary.terms : null;
  const entry = isRecord(terms) ? terms[id] : null;
  return isRecord(entry) && typeof entry.term === "string" ? entry.term : null;
};

const TERMS = Object.keys(GLOSSARY_ANCHORS).filter(isTerm);

describe.each(TERMS)("the app explains %s", (term) => {
  test.each(LOCALES)("as a term of the lexicon, linked in %s", (locale) => {
    const name = siteTerm(locale, term);
    expect(name).not.toBeNull();
    const anchor: string = GLOSSARY_ANCHORS[term][locale];
    expect(anchor).toBe(termAnchor(name ?? ""));
    expect(glossaryUrl(term, locale)).toBe(
      `https://urahn.app${pagePath(locale, "glossary")}#${anchor}`
    );
  });

  test("in words of its own", () => {
    expect(de.terms[term].title.length).toBeGreaterThan(0);
    expect(de.terms[term].text.length).toBeGreaterThan(0);
  });
});

test("every hint text belongs to a term the app explains", () => {
  expect(Object.keys(de.terms).toSorted()).toEqual(TERMS.toSorted());
});

test.each(LOCALES)("links to the website lead to its pages in %s", (locale) => {
  for (const page of ["glossary", "home", "news"] as const) {
    expect(websiteUrl(page, locale)).toBe(
      `https://urahn.app${pagePath(locale, page)}`
    );
  }
});
