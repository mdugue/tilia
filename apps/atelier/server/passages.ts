import type { Passage } from "../src/research/types.ts";

/*
 * What the two indexes of the Deutsche Digitale Bibliothek have in common:
 * newspapers and archive files are searched by a name that stands in a text.
 */

export interface PassageSearch {
  surname: string;
  given?: string;
  /** Also finds the surname with one letter misread or spelled otherwise. */
  misread?: boolean;
  /** Words that have to stand in the text as well. */
  words?: string[];
  fromYear?: number;
  toYear?: number;
}

/** A source of texts that name people. */
export interface PassageSource {
  site: string;
  search: (
    query: PassageSearch,
    signal?: AbortSignal
  ) => Promise<{ total: number; passages: Passage[] }>;
  /** The text around a word; `null` where there is none. */
  read: (
    id: string,
    word: string,
    signal?: AbortSignal
  ) => Promise<Passage | null>;
}

/** How far apart, in words, a given name and a surname may stand. */
const NAME_DISTANCE = 4;
/** Letters before and after a word that are read with it. */
const AROUND = 1200;
const MAX_WINDOWS = 3;
const TIMEOUT_MS = 30_000;
export const GAP = " […] ";

const SPACES = /\s+/gu;
export const flat = (text: string): string =>
  text.replaceAll(SPACES, " ").trim();

const NOT_A_WORD = /[^\p{L}\p{N}]+/gu;
/** The bare words: nothing the index would take for a part of a query. */
export const wordsOf = (text: string): string[] =>
  text.replaceAll(NOT_A_WORD, " ").trim().split(" ").filter(Boolean);

const phrase = (words: string[]): string => `"${words.join(" ")}"`;

/**
 * The name and the further words as clauses of a query, in a field
 * ("plainpagefulltext:") or, with "", in what the index searches by itself.
 */
export const textClauses = (
  { given, misread, surname, words = [] }: PassageSearch,
  field: string
): string[] => {
  const names = wordsOf(surname);
  const [first] = wordsOf(given ?? "");
  const further = words
    .map(wordsOf)
    .filter((parts) => parts.length > 0)
    .map((parts) => `${field}${phrase(parts)}`);
  if (misread) {
    return [
      ...names.map((name) => `${field}${name}~1`),
      ...(first ? [`${field}${phrase([first])}`] : []),
      ...further,
    ];
  }
  return [
    first
      ? `${field}${phrase([first, ...names])}~${NAME_DISTANCE}`
      : `${field}${phrase(names)}`,
    ...further,
  ];
};

/** The one entry with this id. */
export const idClause = (id: string): string =>
  `id:"${id.replaceAll(/["\\]/gu, "")}"`;

/** The text around a word, at each place where it stands. */
export const windowsAround = (
  text: string,
  word: string,
  around = AROUND
): string => {
  const whole = flat(text);
  const wanted = flat(word).toLowerCase();
  const lower = whole.toLowerCase();
  const windows: [number, number][] = [];
  let at = wanted ? lower.indexOf(wanted) : -1;
  while (at !== -1 && windows.length <= MAX_WINDOWS) {
    const from = Math.max(0, at - around);
    const to = Math.min(whole.length, at + wanted.length + around);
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

export type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** Asks an index of the DDB; whoever asks checks the shape of the answer. */
export const askIndex = async (
  request: Fetch,
  index: string,
  parameters: Record<string, string>,
  signal?: AbortSignal
): Promise<unknown> => {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const response = await request(
    `https://api.deutsche-digitale-bibliothek.de/2/search/index/${index}/select?${new URLSearchParams({ ...parameters, wt: "json" }).toString()}`,
    { signal: signal ? AbortSignal.any([signal, timeout]) : timeout }
  );
  if (!response.ok) {
    throw new Error(`The index answered with status ${response.status}.`);
  }
  return await response.json();
};
