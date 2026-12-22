import {
  keptApartPairs,
  MERGE_KINDS,
  mergeOf,
  mergesInside,
  rowsOfKind,
} from "@urahn/core";
import type {
  DuplicateFind,
  Duplicates,
  InsideFind,
  MergeKind,
  RecordMerge,
  SanityIssue,
  TreeSnapshot,
} from "@urahn/core";

import type { FilterField } from "../../../components/filters/model";
import { searchKey, searchWords } from "../../../lib/search";

/** Key of the duplicates in the filter store. */
export const DUPLICATES_REGISTER = "duplicates";

/** The checks that find a record entered twice; the rest are hints. */
export const DUPLICATE_CODES: ReadonlySet<SanityIssue["code"]> = new Set([
  "duplicate_candidate",
  "duplicate_family",
]);

export const isDuplicateIssue = ({ code }: SanityIssue): boolean =>
  DUPLICATE_CODES.has(code);

export const DUPLICATE_KINDS = ["person", "family", ...MERGE_KINDS] as const;
export type DuplicateKind = (typeof DUPLICATE_KINDS)[number];

interface EntryBase {
  key: string;
  kind: DuplicateKind;
  /** What the search looks in. */
  names: readonly string[];
}

/** One question of the list: are these one, or does this lie in that. */
export type DuplicateEntry = EntryBase &
  (
    | { type: "find"; kind: MergeKind; find: DuplicateFind }
    | { type: "inside"; inside: InsideFind }
    | { type: "issue"; issue: SanityIssue }
    /** Called different before; listed only when asked for. */
    | { type: "apart"; ids: [string, string] }
  );

export type NameOfEntry = (kind: DuplicateKind, id: string) => string;

/** The kind of two records of the tree, null when one of them is gone. */
const kindOf = (
  snapshot: TreeSnapshot,
  ids: readonly string[]
): DuplicateKind | null => {
  if (ids.every((id) => snapshot.persons.has(id))) {
    return "person";
  }
  return (
    MERGE_KINDS.find((kind) => {
      const rows = rowsOfKind(snapshot, kind);
      return ids.every((id) => rows.has(id));
    }) ?? null
  );
};

/** Everything found, one kind after the other, the certain finds first. */
export const entriesOf = (
  { finds, inside }: Duplicates,
  issues: readonly SanityIssue[],
  nameOf: NameOfEntry
): DuplicateEntry[] => {
  const entries: DuplicateEntry[] = [
    ...issues.map((issue): DuplicateEntry => ({
      issue,
      key: issue.id,
      kind: issue.code === "duplicate_family" ? "family" : "person",
      names: issue.personIds.map((id) => nameOf("person", id)),
      type: "issue",
    })),
    ...finds.map((find): DuplicateEntry => ({
      find,
      key: `find:${find.ids.join("|")}`,
      kind: find.kind,
      names: find.ids.map((id) => nameOf(find.kind, id)),
      type: "find",
    })),
    ...inside.map((find): DuplicateEntry => ({
      inside: find,
      key: `inside:${find.placeId}`,
      kind: "place",
      names: [nameOf("place", find.placeId), nameOf("place", find.insideId)],
      type: "inside",
    })),
  ];
  return DUPLICATE_KINDS.flatMap((kind) =>
    entries.filter((entry) => entry.kind === kind)
  );
};

/** The pairs called different whose records are both still there. */
export const apartEntriesOf = (
  snapshot: TreeSnapshot,
  nameOf: NameOfEntry
): DuplicateEntry[] =>
  keptApartPairs(snapshot).flatMap((ids): DuplicateEntry[] => {
    const kind = kindOf(snapshot, ids);
    return kind
      ? [
          {
            ids,
            key: `apart:${ids.join("|")}`,
            kind,
            names: ids.map((id) => nameOf(kind, id)),
            type: "apart",
          },
        ]
      : [];
  });

/** Entries that name a record in which every word of `query` is found. */
export const searchEntries = (
  entries: readonly DuplicateEntry[],
  query: string
): readonly DuplicateEntry[] => {
  const words = searchWords(query);
  return words.length === 0
    ? entries
    : entries.filter(({ names }) => {
        const text = names.map(searchKey).join("");
        return words.every((word) => text.includes(word));
      });
};

/** The one thing the list is filtered by: what is there twice. */
export const duplicateFields = (
  label: string,
  nameOfKind: (kind: DuplicateKind) => string
): FilterField<DuplicateEntry>[] => [
  {
    id: "kind",
    kind: "values",
    label,
    options: DUPLICATE_KINDS,
    valueLabel: (value) => {
      const kind = DUPLICATE_KINDS.find((known) => known === value);
      return kind ? nameOfKind(kind) : value;
    },
    valuesOf: (entry) => entry.kind,
  },
];

export const certainFinds = (
  entries: readonly DuplicateEntry[]
): DuplicateFind[] =>
  entries.flatMap((entry) =>
    entry.type === "find" && entry.find.certain ? [entry.find] : []
  );

/** The finds as merges, each with what becomes one along with it. */
export const mergesOf = (
  snapshot: TreeSnapshot,
  finds: readonly DuplicateFind[]
): RecordMerge[] =>
  finds.flatMap(({ ids, kind }) => {
    const merge = mergeOf(snapshot, kind, ids);
    return [merge, ...mergesInside(snapshot, merge)];
  });

export type DuplicateRow =
  | { type: "header"; key: string; kind: DuplicateKind; count: number }
  | { type: "entry"; key: string; entry: DuplicateEntry };

/** Entries under a heading for each kind, for a virtualised list. */
export const duplicateRows = (
  entries: readonly DuplicateEntry[]
): DuplicateRow[] =>
  DUPLICATE_KINDS.flatMap((kind): DuplicateRow[] => {
    const ofKind = entries.filter((entry) => entry.kind === kind);
    return ofKind.length === 0
      ? []
      : [
          { count: ofKind.length, key: `kind:${kind}`, kind, type: "header" },
          ...ofKind.map((entry): DuplicateRow => ({
            entry,
            key: entry.key,
            type: "entry",
          })),
        ];
  });
