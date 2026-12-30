import { z } from "zod";

import type { Passage } from "../src/research/types.ts";
import {
  askIndex,
  flat,
  GAP,
  idClause,
  textClauses,
  windowsAround,
  wordsOf,
} from "./passages.ts";
import type { Fetch, PassageSearch, PassageSource } from "./passages.ts";
import { canonicalDate } from "./wikitree.ts";

/*
 * The newspaper portal of the Deutsche Digitale Bibliothek through its
 * public API, without a key: a Solr index of pages with their machine-read
 * text. https://api.deutsche-digitale-bibliothek.de/2/q/openapi
 */

export const NEWSPAPERS = "DDB-Zeitungsportal";
const INDEX = "newspaper-issues";
const PAGE = "https://www.deutsche-digitale-bibliothek.de/newspaper/item/";
const MAX_HITS = 12;
const SNIPPET_LENGTH = 350;
/** Letters of a page that are looked through for the text around a hit. */
const LONGEST_PAGE = 500_000;
const FIELD = "plainpagefulltext";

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

/** The index marks the words it found. */
const HIT_MARKS = /<\/?em>/gu;

const EDITION = /,[^,]*ausgabe$/iu;

/** "Leipziger Tageblatt : Amtsblatt …, 02-Abendausgabe" by its name alone. */
const nameOfPaper = (title: string): string => {
  const [name = ""] = flat(title).split(" : ");
  return name.replace(EDITION, "");
};

const DAY = /^\d{4}-\d{2}-\d{2}/u;

const passageOf = (entry: Page, text: string): Passage => {
  // "<issue>-ALTO6951449_DDB_FULLTEXT": the portal shows pages by issue.
  const [issue = entry.id] = entry.id.split("-");
  const number = entry.pagenumber ? String(entry.pagenumber) : null;
  return {
    archive: null,
    date: canonicalDate(DAY.exec(entry.publication_date ?? "")?.[0]),
    id: entry.id,
    kind: "newspaper",
    page: number,
    text,
    title: nameOfPaper(entry.paper_title ?? "") || NEWSPAPERS,
    url: `${PAGE}${encodeURIComponent(issue)}${number ? `?issuepage=${encodeURIComponent(number)}` : ""}`,
  };
};

const dayOf = (year: number | undefined, day: string): string =>
  year ? `${String(year).padStart(4, "0")}-${day}` : "*";

const queryOf = (query: PassageSearch): string => {
  const { fromYear, toYear } = query;
  return [
    "type:page",
    ...textClauses(query, `${FIELD}:`),
    ...(fromYear || toYear
      ? [
          `publication_date:[${dayOf(fromYear, "01-01T00:00:00Z")} TO ${dayOf(toYear, "12-31T23:59:59Z")}]`,
        ]
      : []),
  ].join(" AND ");
};

export const createNewspapers = (request: Fetch = fetch): PassageSource => ({
  read: async (id, word, signal) => {
    const { response } = answer.parse(
      await askIndex(
        request,
        INDEX,
        {
          fl: `id,pagenumber,paper_title,publication_date,${FIELD}`,
          q: idClause(id),
          rows: "1",
        },
        signal
      )
    );
    const [entry] = response.docs;
    const text = entry && windowsAround(entry.plainpagefulltext ?? "", word);
    return entry && text ? passageOf(entry, text) : null;
  },
  search: async (query, signal) => {
    if (wordsOf(query.surname).length === 0) {
      return { passages: [], total: 0 };
    }
    const { highlighting, response } = answer.parse(
      await askIndex(
        request,
        INDEX,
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
      )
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
  site: NEWSPAPERS,
});
