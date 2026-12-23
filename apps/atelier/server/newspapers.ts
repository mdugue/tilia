import { z } from "zod";

import type { NewspaperPassage } from "../src/research/types.ts";
import { canonicalDate } from "./wikitree.ts";

/*
 * The newspaper portal of the Deutsche Digitale Bibliothek through its
 * public API, without a key: a Solr index of pages with their machine-read
 * text. https://api.deutsche-digitale-bibliothek.de/2/q/openapi
 */

export const NEWSPAPERS = "DDB-Zeitungsportal";
const API =
  "https://api.deutsche-digitale-bibliothek.de/2/search/index/newspaper-issues/select";
const PAGE = "https://www.deutsche-digitale-bibliothek.de/newspaper/item/";
const TIMEOUT_MS = 30_000;
const MAX_HITS = 12;
const SNIPPET_LENGTH = 350;
/** Letters of a page that are looked through for the text around a hit. */
const LONGEST_PAGE = 500_000;
/** How far apart, in words, a given name and a surname may stand. */
const NAME_DISTANCE = 4;
/** Letters before and after a word that are read with it. */
const AROUND = 1200;
const MAX_WINDOWS = 3;
const FIELD = "plainpagefulltext";
const GAP = " […] ";

const page = z.object({
  id: z.string().min(1),
  pagenumber: z.union([z.string(), z.number()]).nullish(),
  paper_title: z.string().nullish(),
  plainpagefulltext: z.string().nullish(),
  publication_date: z.string().nullish(),
});
type Page = z.infer<typeof page>;

const answer = z.object({
  highlighting: z
    .record(z.string(), z.record(z.string(), z.array(z.string())))
    .nullish(),
  response: z.object({ docs: z.array(page), numFound: z.number() }),
});

const SPACES = /\s+/gu;
const flat = (text: string): string => text.replaceAll(SPACES, " ").trim();

/** The index marks the words it found. */
const HIT_MARKS = /<\/?em>/gu;

const NOT_A_WORD = /[^\p{L}\p{N}]+/gu;
/** The bare words: nothing the index would take for a part of a query. */
const wordsOf = (text: string): string[] =>
  text.replaceAll(NOT_A_WORD, " ").trim().split(" ").filter(Boolean);

const phrase = (words: string[]): string => `"${words.join(" ")}"`;

const EDITION = /,[^,]*ausgabe$/iu;

/** "Leipziger Tageblatt : Amtsblatt …, 02-Abendausgabe" by its name alone. */
const nameOfPaper = (title: string): string => {
  const [name = ""] = flat(title).split(" : ");
  return name.replace(EDITION, "");
};

const DAY = /^\d{4}-\d{2}-\d{2}/u;

const passageOf = (entry: Page, text: string): NewspaperPassage => {
  // "<issue>-ALTO6951449_DDB_FULLTEXT": the portal shows pages by issue.
  const [issue = entry.id] = entry.id.split("-");
  const number = entry.pagenumber ? String(entry.pagenumber) : null;
  return {
    date: canonicalDate(DAY.exec(entry.publication_date ?? "")?.[0]),
    id: entry.id,
    page: number,
    paper: nameOfPaper(entry.paper_title ?? "") || NEWSPAPERS,
    text,
    url: `${PAGE}${encodeURIComponent(issue)}${number ? `?issuepage=${encodeURIComponent(number)}` : ""}`,
  };
};

/** The text around a word, at each place where it stands. */
export const windowsAround = (text: string, word: string): string => {
  const whole = flat(text);
  const wanted = flat(word).toLowerCase();
  const lower = whole.toLowerCase();
  const windows: [number, number][] = [];
  let at = wanted ? lower.indexOf(wanted) : -1;
  while (at !== -1 && windows.length <= MAX_WINDOWS) {
    const from = Math.max(0, at - AROUND);
    const to = Math.min(whole.length, at + wanted.length + AROUND);
    const last = windows.at(-1);
    if (last && from <= last[1]) {
      last[1] = to;
    } else {
      windows.push([from, to]);
    }
    at = lower.indexOf(wanted, at + wanted.length);
  }
  return windows
    .slice(0, MAX_WINDOWS)
    .map(([from, to]) => whole.slice(from, to))
    .join(GAP);
};

export interface NewspaperSearch {
  surname: string;
  given?: string;
  /** Also finds the surname with one letter misread. */
  misread?: boolean;
  /** Words that have to stand on the page as well. */
  words?: string[];
  fromYear?: number;
  toYear?: number;
}

export interface Newspapers {
  search: (
    query: NewspaperSearch,
    signal?: AbortSignal
  ) => Promise<{ total: number; passages: NewspaperPassage[] }>;
  /** The page's text around a word; `null` where there is none. */
  read: (
    id: string,
    word: string,
    signal?: AbortSignal
  ) => Promise<NewspaperPassage | null>;
}

const nameClause = ({ given, misread, surname }: NewspaperSearch): string => {
  const names = wordsOf(surname);
  const [first] = wordsOf(given ?? "");
  if (misread) {
    const near = names.map((name) => `${FIELD}:${name}~1`);
    return [...near, ...(first ? [`${FIELD}:${first}`] : [])].join(" AND ");
  }
  return first
    ? `${FIELD}:${phrase([first, ...names])}~${NAME_DISTANCE}`
    : `${FIELD}:${phrase(names)}`;
};

const dayOf = (year: number | undefined, day: string): string =>
  year ? `${String(year).padStart(4, "0")}-${day}` : "*";

const queryOf = (query: NewspaperSearch): string => {
  const { fromYear, toYear, words = [] } = query;
  return [
    "type:page",
    nameClause(query),
    ...words
      .map(wordsOf)
      .filter((parts) => parts.length > 0)
      .map((parts) => `${FIELD}:${phrase(parts)}`),
    ...(fromYear || toYear
      ? [
          `publication_date:[${dayOf(fromYear, "01-01T00:00:00Z")} TO ${dayOf(toYear, "12-31T23:59:59Z")}]`,
        ]
      : []),
  ].join(" AND ");
};

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export const createNewspapers = (request: Fetch = fetch): Newspapers => {
  const ask = async (
    parameters: Record<string, string>,
    signal?: AbortSignal
  ) => {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    const response = await request(
      `${API}?${new URLSearchParams({ ...parameters, wt: "json" }).toString()}`,
      { signal: signal ? AbortSignal.any([signal, timeout]) : timeout }
    );
    if (!response.ok) {
      throw new Error(
        `The newspaper portal answered with status ${response.status}.`
      );
    }
    return answer.parse(await response.json());
  };
  return {
    read: async (id, word, signal) => {
      const { response } = await ask(
        {
          fl: `id,pagenumber,paper_title,publication_date,${FIELD}`,
          q: `id:"${id.replaceAll(/["\\]/gu, "")}"`,
          rows: "1",
        },
        signal
      );
      const [entry] = response.docs;
      const text = entry && windowsAround(entry.plainpagefulltext ?? "", word);
      return entry && text ? passageOf(entry, text) : null;
    },
    search: async (query, signal) => {
      if (wordsOf(query.surname).length === 0) {
        return { passages: [], total: 0 };
      }
      const { highlighting, response } = await ask(
        {
          fl: "id,pagenumber,paper_title,publication_date",
          hl: "true",
          "hl.fl": FIELD,
          "hl.fragsize": String(SNIPPET_LENGTH),
          "hl.maxAnalyzedChars": String(LONGEST_PAGE),
          // The index's own default ("unified") marks nothing here.
          "hl.method": "original",
          "hl.snippets": "2",
          q: queryOf(query),
          rows: String(MAX_HITS),
        },
        signal
      );
      return {
        passages: response.docs.map((entry) =>
          passageOf(
            entry,
            flat(
              (highlighting?.[entry.id]?.[FIELD] ?? [])
                .join(GAP)
                .replaceAll(HIT_MARKS, "")
            )
          )
        ),
        total: response.numFound,
      };
    },
  };
};
