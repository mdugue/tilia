import { describe, expect, test } from "bun:test";

import de from "../../i18n/locales/de/glossary";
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
const german = await siteModule("content/glossary-de.ts");
const english = await siteModule("content/glossary-en.ts");
const glossaries = { de: german.glossaryDe, en: english.glossaryEn };

/** The name of a term on one of the lexicon's pages, `null` without it. */
const siteTerm = (locale: "de" | "en", id: string): string | null => {
  const glossary = glossaries[locale];
  const terms = isRecord(glossary) ? glossary.terms : null;
  const entry = isRecord(terms) ? terms[id] : null;
  return isRecord(entry) && typeof entry.term === "string" ? entry.term : null;
};

const TERMS = Object.keys(GLOSSARY_ANCHORS).filter(isTerm);

describe.each(TERMS)("the app explains %s", (term) => {
  test("as a term of the lexicon, with the anchors of its pages", () => {
    const germanTerm = siteTerm("de", term);
    const englishTerm = siteTerm("en", term);
    expect(germanTerm).not.toBeNull();
    expect(englishTerm).not.toBeNull();
    const anchors: { de: string; en: string } = GLOSSARY_ANCHORS[term];
    expect(anchors).toEqual({
      de: termAnchor(germanTerm ?? ""),
      en: termAnchor(englishTerm ?? ""),
    });
  });

  test("with a link that lands on its entry", () => {
    expect(glossaryUrl(term, "de")).toBe(
      `https://urahn.app${pagePath("de", "glossary")}#${GLOSSARY_ANCHORS[term].de}`
    );
    expect(glossaryUrl(term, "fr")).toBe(
      `https://urahn.app${pagePath("en", "glossary")}#${GLOSSARY_ANCHORS[term].en}`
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

test("a link goes to the German lexicon in German, else to the English one", () => {
  expect(glossaryUrl("ahnenschwund", "de")).toBe(
    `https://urahn.app${pagePath("de", "glossary")}#ahnenschwund`
  );
  for (const locale of ["en", "es", "fr", "pt"]) {
    expect(glossaryUrl("ahnenschwund", locale)).toBe(
      `https://urahn.app${pagePath("en", "glossary")}#pedigree-collapse`
    );
  }
});
