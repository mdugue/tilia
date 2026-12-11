import type { SourceType } from "@urahn/core";

import { GOV_ITEM_PATH, SITES } from "./research-links";

/*
 * A citation made from the address of a page found elsewhere (D-104): a
 * hit at GEDBAS, FamilySearch or Matricula is pasted where a source is
 * searched, and becomes a citation of that website as a source, with the
 * entry's number as the place in it and the address kept. Nothing is
 * fetched: everything comes from the address itself.
 */

export interface LinkSource {
  title: string;
  type: SourceType;
}

export interface LinkCitation {
  source: LinkSource;
  /** The entry in the source, as far as the address names it. */
  page: string | null;
  url: string;
}

/** Words the place in a source is written with, in the user's language. */
export interface LinkWords {
  /** "Bild 12" for a scan of a church book. */
  image: (number: string) => string;
}

type Reader = (url: URL, words: LinkWords) => Omit<LinkCitation, "url">;

const GEDBAS_PERSON = /^\/person\/show\/(?<id>\d+)/u;
const FAMILYSEARCH_TREE =
  /^\/tree\/person\/[a-z]+\/(?<id>[A-Z0-9]{4}-[A-Z0-9]{3,4})/u;
const FAMILYSEARCH_ARK = /^\/ark:\/61903\/(?<id>[0-9]:[0-9]:[A-Z0-9-]+)/u;
const SLUG_DASHES = /[-_]+/gu;
const WORD_START = /(?<start>^|\s)\p{L}/gu;
const WWW = /^www\./u;
const TRAILING_SLASH = /\/+$/u;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:/iu;

/** `decodeURIComponent` that leaves text with a stray "%" as it is. */
const decoded = (text: string): string => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

const titleCase = (slug: string): string =>
  decoded(slug)
    .replaceAll(SLUG_DASHES, " ")
    .trim()
    .replaceAll(WORD_START, (letter) => letter.toUpperCase());

/** `/de/deutschland/passau/aidenbach/001_01/?pg=3` → "Aidenbach 001 01, Bild 3". */
const matriculaPage = (url: URL, linkWords: LinkWords): string | null => {
  const parts = url.pathname.split("/").filter(Boolean);
  // Language, country, diocese, parish, book.
  const [parish, book] = parts.slice(3);
  const where = [parish, book]
    .filter((part): part is string => Boolean(part))
    .map(titleCase);
  const image = url.searchParams.get("pg");
  const line = [where.join(" "), image ? linkWords.image(image) : ""]
    .filter(Boolean)
    .join(", ");
  return line || null;
};

const READERS: Readonly<Record<string, Reader>> = {
  [SITES.matricula]: (url, linkWords) => ({
    page: matriculaPage(url, linkWords),
    source: { title: "Matricula", type: "church_book" },
  }),
  [SITES.familysearch]: (url) => {
    const tree = FAMILYSEARCH_TREE.exec(url.pathname)?.groups?.id;
    if (tree) {
      return {
        page: tree,
        source: { title: "FamilySearch Family Tree", type: "online_tree" },
      };
    }
    const record = FAMILYSEARCH_ARK.exec(url.pathname)?.groups?.id;
    return {
      page: record ?? null,
      source: { title: "FamilySearch", type: "website" },
    };
  },
  [SITES.gedbas]: (url) => {
    const person = GEDBAS_PERSON.exec(url.pathname)?.groups?.id;
    return {
      page: person ? `Person ${person}` : null,
      source: { title: "GEDBAS", type: "online_tree" },
    };
  },
  [SITES.gov]: (url) => ({
    page: url.pathname.startsWith(GOV_ITEM_PATH)
      ? decoded(url.pathname.slice(GOV_ITEM_PATH.length).split("/")[0] ?? "") ||
        null
      : null,
    source: { title: "GOV", type: "website" },
  }),
  "online-ofb.de": (url) => {
    const book = url.searchParams.get("ofb");
    const entry = url.searchParams.get("ID");
    return {
      page: entry ? `ID ${entry}` : null,
      source: {
        title: book ? `Online-OFB ${titleCase(book)}` : "Online-OFB",
        type: "family_book",
      },
    };
  },
};

const hostOf = (url: URL): string => url.hostname.replace(WWW, "");

/**
 * What two addresses of the same page have in common, whatever way they
 * were written: without the scheme, "www.", a slash at the end and the
 * order of the query, and what only says how it is shown (the language,
 * tracking). `null` for what is no web address.
 */
export const linkKey = (address: string): string | null => {
  const trimmed = address.trim();
  const full = HAS_SCHEME.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (!URL.canParse(full)) {
    return null;
  }
  const url = new URL(full);
  if (!hostOf(url).includes(".")) {
    return null;
  }
  const kept = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    if (key !== "lang" && !key.startsWith("utm_")) {
      kept.append(key, value);
    }
  }
  kept.sort();
  const path = url.pathname.replace(TRAILING_SLASH, "");
  const query = kept.size > 0 ? `?${kept}` : "";
  return `${hostOf(url)}${path}${query}`;
};

/**
 * The citation a pasted address stands for, or `null` when the text is
 * not the address of a web page. A website Urahn does not know becomes a
 * source named by its host.
 */
export const citationFromLink = (
  text: string,
  linkWords: LinkWords
): LinkCitation | null => {
  const trimmed = text.trim();
  if (!URL.canParse(trimmed)) {
    return null;
  }
  const url = new URL(trimmed);
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    return null;
  }
  const host = hostOf(url);
  if (!host.includes(".")) {
    return null;
  }
  const read = READERS[host];
  return {
    ...(read
      ? read(url, linkWords)
      : { page: null, source: { title: host, type: "website" } }),
    url: url.toString(),
  };
};
