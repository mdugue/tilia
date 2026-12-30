import { colognePhonetic } from "../phonetics";
import type { DatabaseAdapter, SqlStatement, SqlValue } from "../ports";

export const SEARCH_KINDS = [
  "person",
  "place",
  "source",
  "citation",
  "repository",
  "note",
  "media",
] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number];

/** A SQL fragment that yields entity ids, e.g. `= ?` or `IN (SELECT …)`. */
export interface IdFilter {
  sql: string;
  params: SqlValue[];
}

const text = (...columns: string[]): string =>
  `trim(${columns.map((column) => `coalesce(${column}, '')`).join(" || ' ' || ")})`;

/** The parts of a name in another script (`person_names.forms`). */
const FORM_PARTS = [
  "prefix",
  "given",
  "nickname",
  "surnamePrefix",
  "surname",
  "suffix",
].map((part) => `json_extract(f.value, '$.${part}')`);

/**
 * One `INSERT … SELECT` per kind that derives the search document from the
 * current rows. `{filter}` is replaced by an id filter (or removed).
 */
export const DOCUMENT_SQL: Record<SearchKind, string> = {
  citation: `SELECT 'citation', c.id, ${text("s.title", "c.page")}, ${text("c.transcription", "c.note")}
    FROM citations c JOIN sources s ON s.id = c.source_id
    WHERE c.deleted_at IS NULL {filter:c.id}`,
  media: `SELECT 'media', m.id, ${text("m.title", "m.original_name")}, ${text("m.description", "m.transcription")}
    FROM media_items m WHERE m.deleted_at IS NULL {filter:m.id}`,
  note: `SELECT 'note', n.id, '', n.body
    FROM research_notes n WHERE n.deleted_at IS NULL {filter:n.id}`,
  person: `SELECT 'person', p.id,
      coalesce((SELECT group_concat(${text("n.prefix", "n.given", "n.nickname", "n.surname_prefix", "n.surname", "n.suffix")}
          || coalesce((SELECT ' / ' || group_concat(${text(...FORM_PARTS)}, ' / ') FROM json_each(n.forms) f), ''), ' / ')
        FROM person_names n WHERE n.person_id = p.id AND n.deleted_at IS NULL), ''),
      coalesce((SELECT group_concat(${text("e.value", "e.description", "e.custom_label", "pl.name")}, ' ')
        FROM event_participants ep
        JOIN events e ON e.id = ep.event_id AND e.deleted_at IS NULL
        LEFT JOIN places pl ON pl.id = e.place_id
        WHERE ep.person_id = p.id AND ep.deleted_at IS NULL), '')
    FROM persons p WHERE p.deleted_at IS NULL {filter:p.id}`,
  place: `SELECT 'place', pl.id, pl.name,
      coalesce((SELECT group_concat(pn.name, ' / ') FROM place_names pn
        WHERE pn.place_id = pl.id AND pn.deleted_at IS NULL), '') || ' ' || coalesce(pl.gov_id, '')
    FROM places pl WHERE pl.deleted_at IS NULL {filter:pl.id}`,
  repository: `SELECT 'repository', r.id, r.name, ${text("r.address", "r.note")}
    FROM repositories r WHERE r.deleted_at IS NULL {filter:r.id}`,
  source: `SELECT 'source', s.id, ${text("s.title", "s.abbreviation")}, ${text("s.author", "s.publication", "s.call_number", "s.text", "s.note")}
    FROM sources s WHERE s.deleted_at IS NULL {filter:s.id}`,
};

const FILTER_SLOT = /\{filter:[\w.]+\}/u;
const FILTER_PREFIX_LENGTH = "{filter:".length;
const INSERT_PREFIX =
  "INSERT INTO search_index (kind, entity_id, title, body) ";

const documentSql = (kind: SearchKind, filter?: IdFilter): string =>
  INSERT_PREFIX +
  DOCUMENT_SQL[kind].replace(FILTER_SLOT, (slot) =>
    filter ? `AND ${slot.slice(FILTER_PREFIX_LENGTH, -1)} ${filter.sql}` : ""
  );

/** Statements that refresh the search documents selected by `filter`. */
export const reindexStatements = (
  kind: SearchKind,
  filter: IdFilter
): SqlStatement[] => [
  {
    params: [kind, ...filter.params],
    sql: `DELETE FROM search_index WHERE kind = ? AND entity_id ${filter.sql}`,
  },
  { params: filter.params, sql: documentSql(kind, filter) },
];

/** Statements that rebuild the whole index (after imports, undo, repair). */
export const rebuildSearchStatements = (): SqlStatement[] => [
  { sql: "DELETE FROM search_index" },
  ...SEARCH_KINDS.map((kind) => ({ sql: documentSql(kind) })),
];

export interface SearchHit {
  kind: SearchKind;
  id: string;
  title: string;
  /** Matching excerpt from the body; may be empty. */
  snippet: string;
  /** How the hit was found; phonetic hits rank after text hits. */
  match: "text" | "phonetic";
}

export interface SearchOptions {
  kinds?: readonly SearchKind[];
  limit?: number;
}

const TOKEN = /[\p{L}\p{N}]+/gu;
const HAS_LETTER = /\p{L}/u;
const DEFAULT_LIMIT = 50;
const MIN_PHONETIC_LENGTH = 3;
const TITLE_WEIGHT = 10;

const isSearchKind = (value: unknown): value is SearchKind =>
  SEARCH_KINDS.some((kind) => kind === value);

/**
 * The words of an input. Accents written as a character of their own would
 * end a word in the middle: a name copied from a file name on a Mac has
 * them, and "İ" gets one by being lower-cased.
 */
export const tokenize = (input: string): string[] =>
  (input.normalize("NFC").match(TOKEN) ?? []).map((word) => word.toLowerCase());

/** FTS5 query: all tokens must match, each as a prefix. */
export const toFtsQuery = (input: string): string =>
  tokenize(input)
    .map((token) => `"${token}"*`)
    .join(" ");

const textHits = async (
  db: DatabaseAdapter,
  query: string,
  kinds: readonly SearchKind[],
  limit: number
): Promise<SearchHit[]> => {
  const placeholders = kinds.map(() => "?").join(", ");
  const { rows } = await db.query({
    params: [query, ...kinds, limit],
    sql: `SELECT kind, entity_id, title, snippet(search_index, 3, '', '', '…', 12)
      FROM search_index
      WHERE search_index MATCH ? AND kind IN (${placeholders})
      ORDER BY bm25(search_index, 0.0, 0.0, ${TITLE_WEIGHT}.0, 1.0)
      LIMIT ?`,
  });
  const hits: SearchHit[] = [];
  for (const [kind, id, title, snippet] of rows) {
    if (isSearchKind(kind)) {
      hits.push({
        id: String(id),
        kind,
        match: "text",
        snippet: String(snippet ?? ""),
        title: String(title ?? ""),
      });
    }
  }
  return hits;
};

/** Persons whose surname or given name sounds like one of the tokens. */
const phoneticHits = async (
  db: DatabaseAdapter,
  tokens: readonly string[],
  limit: number
): Promise<SearchHit[]> => {
  const codes = tokens
    .filter(
      (token) => token.length >= MIN_PHONETIC_LENGTH && HAS_LETTER.test(token)
    )
    .map((token) => colognePhonetic(token))
    .filter((code) => code !== "");
  if (codes.length === 0) {
    return [];
  }
  const placeholders = codes.map(() => "?").join(", ");
  const { rows } = await db.query({
    params: [...codes, ...codes, limit],
    sql: `SELECT entity_id, title FROM search_index
      WHERE kind = 'person' AND entity_id IN (
        SELECT person_id FROM person_names
        WHERE deleted_at IS NULL
          AND (cologne_surname IN (${placeholders}) OR cologne_given IN (${placeholders})))
      LIMIT ?`,
  });
  return rows.map(([id, title]) => ({
    id: String(id),
    kind: "person" as const,
    match: "phonetic" as const,
    snippet: "",
    title: String(title ?? ""),
  }));
};

/**
 * Global search: FTS5 prefix match over all documents, followed by persons
 * that only match phonetically (Kölner Phonetik: Meier ≈ Mayr ≈ Meyer).
 */
export const searchTree = async (
  db: DatabaseAdapter,
  input: string,
  options: SearchOptions = {}
): Promise<SearchHit[]> => {
  const tokens = tokenize(input);
  if (tokens.length === 0) {
    return [];
  }
  const kinds = options.kinds ?? SEARCH_KINDS;
  const limit = options.limit ?? DEFAULT_LIMIT;
  const hits = await textHits(db, toFtsQuery(input), kinds, limit);
  if (kinds.includes("person") && hits.length < limit) {
    const seen = new Set(hits.map((hit) => `${hit.kind}:${hit.id}`));
    const extra = await phoneticHits(db, tokens, limit);
    for (const hit of extra) {
      if (!seen.has(`person:${hit.id}`) && hits.length < limit) {
        hits.push(hit);
      }
    }
  }
  return hits;
};
