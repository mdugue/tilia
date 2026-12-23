import { z } from "zod";

import type { Passage } from "../src/research/types.ts";
import {
  askIndex,
  flat,
  idClause,
  textClauses,
  windowsAround,
  wordsOf,
} from "./passages.ts";
import type { Fetch, PassageSearch, PassageSource } from "./passages.ts";

/*
 * The files of German archives in the Deutsche Digitale Bibliothek, through
 * the same public API as the newspapers: what the archives' finding aids say
 * of each file, not the files themselves. Many name the people a file is
 * about, some with dates and family (emigration, estates, students).
 */

export const ARCHIVES = "Deutsche Digitale Bibliothek";
const INDEX = "search";
const PAGE = "https://www.deutsche-digitale-bibliothek.de/item/";
/** Archives, as opposed to libraries, museums and the like. */
const IN_ARCHIVES = "sector_fct:sec_01";
const FIELDS =
  "id,label,view,apd_context,apd_reference_number,begin_time,dataprovider_fct,end_time";
const MAX_HITS = 15;
/** A description up to this length is shown whole in a list of hits. */
const SHORT = 500;
/** Letters around the name where it is longer: some list a whole village. */
const AROUND_HIT = 200;

const texts = z.array(z.string()).nullish();
const days = z.array(z.number()).nullish();
const file = z.object({
  apd_context: z.string().nullish(),
  apd_reference_number: texts,
  begin_time: days,
  dataprovider_fct: texts,
  end_time: days,
  id: z.string().min(1),
  label: texts,
  view: texts,
});
type File = z.infer<typeof file>;

const answer = z.object({
  response: z.object({ docs: z.array(file), numFound: z.number() }),
});

/** The index counts days; the first of January of the year 1 is day 1. */
const DAY_MS = 86_400_000;
const DAY_OF_1970 = 719_164;
const dayOf = (year: number): number =>
  Date.UTC(year, 0, 1) / DAY_MS + DAY_OF_1970;
const yearOf = (day: number): number =>
  new Date((day - DAY_OF_1970) * DAY_MS).getUTCFullYear();

/** The years a file covers, as a canonical date. */
const yearsOf = ({ begin_time, end_time }: File): string | null => {
  const [begin] = begin_time ?? [];
  if (begin === undefined) {
    return null;
  }
  const from = yearOf(begin);
  const to = yearOf(end_time?.[0] ?? begin);
  return to > from ? `FROM ${from} TO ${to}` : String(from);
};

const TERMS_OF_USE = /Nutzungsbedingungen|Verwertungsrechte/u;

/** What the finding aid says, without what is shown beside it. */
const textOf = ({
  apd_context,
  apd_reference_number,
  label,
  view,
}: File): string => {
  const beside = new Set([...(apd_reference_number ?? []), apd_context]);
  const lines = [...(label ?? []), ...(view ?? [])].filter(
    (line) => !(beside.has(line) || TERMS_OF_USE.test(line))
  );
  return [...new Set(lines.map(flat))].filter(Boolean).join("; ");
};

const LEVEL = " >> ";

const passageOf = (entry: File, text: string): Passage => {
  const archive = entry.dataprovider_fct?.[0] ?? null;
  // The way through the finding aid tells the place: it is read with the text.
  const [fonds = "", ...way] = (entry.apd_context ?? "").split(LEVEL);
  return {
    archive,
    date: yearsOf(entry),
    id: entry.id,
    kind: "archive",
    page: entry.apd_reference_number?.[0] ?? null,
    text: way.length > 0 ? `${text} (${way.join(LEVEL)})` : text,
    title: flat(fonds) || archive || ARCHIVES,
    url: `${PAGE}${encodeURIComponent(entry.id)}`,
  };
};

/** Files without a date are kept: whole fonds have none. */
const queryOf = (query: PassageSearch): string =>
  [
    ...textClauses(query, ""),
    IN_ARCHIVES,
    ...(query.toYear
      ? [`NOT begin_time:[${dayOf(query.toYear + 1)} TO *]`]
      : []),
    ...(query.fromYear
      ? [`NOT end_time:[* TO ${dayOf(query.fromYear) - 1}]`]
      : []),
  ].join(" AND ");

export const createArchives = (request: Fetch = fetch): PassageSource => ({
  read: async (id, word, signal) => {
    const { response } = answer.parse(
      await askIndex(
        request,
        INDEX,
        { fl: FIELDS, q: `${idClause(id)} AND ${IN_ARCHIVES}`, rows: "1" },
        signal
      )
    );
    const [entry] = response.docs;
    const text = entry && windowsAround(textOf(entry), word);
    return entry && text ? passageOf(entry, text) : null;
  },
  search: async (query, signal) => {
    const names = wordsOf(query.surname);
    if (names.length === 0) {
      return { passages: [], total: 0 };
    }
    const { response } = answer.parse(
      await askIndex(
        request,
        INDEX,
        { fl: FIELDS, q: queryOf(query), rows: String(MAX_HITS) },
        signal
      )
    );
    return {
      passages: response.docs.map((entry) => {
        const text = textOf(entry);
        return passageOf(
          entry,
          text.length <= SHORT
            ? text
            : windowsAround(text, names.join(" "), AROUND_HIT) ||
                text.slice(0, SHORT)
        );
      }),
      total: response.numFound,
    };
  },
  site: ARCHIVES,
});
