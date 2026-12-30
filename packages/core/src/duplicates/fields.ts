import { normalizeName } from "../phonetics";
import { placeChain } from "../snapshot/selectors";
import { targetKey } from "../snapshot/types";
import type {
  Citation,
  Place,
  Repository,
  Source,
  TreeSnapshot,
} from "../snapshot/types";
import { norm } from "../tree-merge/keys";

/*
 * What records of one kind say, field by field, so that several of them can
 * be laid next to each other. A field is what a person would call one: the
 * position is one, though it takes two columns.
 */

/** Kinds of records that `mergeRecords` makes one of. */
export const MERGE_KINDS = [
  "place",
  "source",
  "repository",
  "citation",
] as const;
export type MergeKind = (typeof MERGE_KINDS)[number];

export interface MergeRows {
  place: Place;
  source: Source;
  repository: Repository;
  citation: Citation;
}

export const rowsOfKind = <K extends MergeKind>(
  snapshot: TreeSnapshot,
  kind: K
): ReadonlyMap<string, MergeRows[K]> => {
  const maps: { [Kind in MergeKind]: ReadonlyMap<string, MergeRows[Kind]> } = {
    citation: snapshot.citations,
    place: snapshot.places,
    repository: snapshot.repositories,
    source: snapshot.sources,
  };
  return maps[kind];
};

interface FieldSpec<Row> {
  columns: readonly (keyof Row)[];
  /** What the field says, for comparing; empty when it says nothing. */
  read: (row: Row, snapshot: TreeSnapshot) => string;
}

const textField = <Row>(column: keyof Row): FieldSpec<Row> => ({
  columns: [column],
  read: (row) => {
    const value = row[column];
    return typeof value === "string" ? norm(value) : "";
  },
});

/** Kinds nobody chose: they give way to one somebody did. */
const typeField = <Row extends { type: string }>(): FieldSpec<Row> => ({
  columns: ["type"],
  read: ({ type }) => (type === "other" ? "" : type),
});

const COORDINATE_DIGITS = 5;

const PLACE_FIELDS = {
  name: textField<Place>("name"),
  type: typeField<Place>(),
  parent: {
    columns: ["parentId"],
    // Two records of the same parent say the same about where a place lies.
    read: ({ parentId }, snapshot) =>
      parentId
        ? placeChain(snapshot, parentId)
            .map((place) => norm(place.name))
            .join("\n")
        : "",
  },
  position: {
    columns: ["lat", "lng"],
    read: ({ lat, lng }) =>
      lat === null || lng === null
        ? ""
        : `${lat.toFixed(COORDINATE_DIGITS)} ${lng.toFixed(COORDINATE_DIGITS)}`,
  },
  govId: textField<Place>("govId"),
} as const satisfies Record<string, FieldSpec<Place>>;

const SOURCE_FIELDS = {
  title: textField<Source>("title"),
  type: typeField<Source>(),
  abbreviation: textField<Source>("abbreviation"),
  author: textField<Source>("author"),
  publication: textField<Source>("publication"),
  repository: {
    columns: ["repositoryId"],
    read: ({ repositoryId }, snapshot) =>
      norm(
        repositoryId ? snapshot.repositories.get(repositoryId)?.name : undefined
      ),
  },
  callNumber: textField<Source>("callNumber"),
} as const satisfies Record<string, FieldSpec<Source>>;

const REPOSITORY_FIELDS = {
  name: textField<Repository>("name"),
  address: textField<Repository>("address"),
  url: textField<Repository>("url"),
  email: textField<Repository>("email"),
  phone: textField<Repository>("phone"),
} as const satisfies Record<string, FieldSpec<Repository>>;

const CITATION_FIELDS = {
  page: textField<Citation>("page"),
  date: {
    columns: ["dateValue", "dateSortMin", "dateSortMax"],
    read: ({ dateValue }) => dateValue ?? "",
  },
  transcription: {
    columns: ["transcription", "transcriptionStatus"],
    read: ({ transcription }) => norm(transcription),
  },
  evidence: {
    columns: ["quality", "sourceKind"],
    read: ({ quality, sourceKind }) =>
      quality === null && sourceKind === null
        ? ""
        : `${quality ?? ""} ${sourceKind ?? ""}`,
  },
  url: textField<Citation>("url"),
} as const satisfies Record<string, FieldSpec<Citation>>;

const FIELDS = {
  citation: CITATION_FIELDS,
  place: PLACE_FIELDS,
  repository: REPOSITORY_FIELDS,
  source: SOURCE_FIELDS,
} as const;

export type PlaceField = keyof typeof PLACE_FIELDS;
export type SourceField = keyof typeof SOURCE_FIELDS;
export type RepositoryField = keyof typeof REPOSITORY_FIELDS;
export type CitationField = keyof typeof CITATION_FIELDS;
export type MergeField =
  | PlaceField
  | SourceField
  | RepositoryField
  | CitationField;

/** One field of several records, next to each other. */
export interface ComparedField {
  field: MergeField;
  columns: readonly string[];
  /** What each record says, in the order they were asked for. */
  says: readonly string[];
  /** The record whose value leads unless another is chosen. */
  choice: string;
  /** At least two records say something, and not the same. */
  differs: boolean;
}

const chainLength = (parents: string): number => parents.split("\n").length;

/** Every part of `part` stands in `whole`, in the same order. */
const isWithinChain = (
  part: readonly string[],
  whole: readonly string[]
): boolean => {
  let found = 0;
  for (const name of whole) {
    if (found < part.length && name === part[found]) {
      found += 1;
    }
  }
  return found === part.length;
};

/** One says where it lies as the other does, or less of it. */
export const areAroundAlike = (
  a: readonly string[],
  b: readonly string[]
): boolean => isWithinChain(a, b) || isWithinChain(b, a);

const addsToChain = (parents: string, chosen: string): boolean =>
  !isWithinChain(parents.split("\n"), chosen.split("\n"));

const linksOf = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  id: string
): number => {
  const key = targetKey(kind, id);
  return (
    (snapshot.citationLinksByTarget.get(key)?.length ?? 0) +
    (snapshot.mediaLinksByTarget.get(key)?.length ?? 0) +
    (snapshot.notesByTarget.get(key)?.length ?? 0)
  );
};

/** How many records refer to this one: the one used most is kept. */
export const referencesTo = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  id: string
): number => {
  const counts: Record<MergeKind, () => number> = {
    citation: () => snapshot.citationLinksByCitation.get(id)?.length ?? 0,
    place: () =>
      (snapshot.eventsByPlace.get(id)?.length ?? 0) +
      (snapshot.placeChildren.get(id)?.length ?? 0),
    repository: () => snapshot.sourcesByRepository.get(id)?.length ?? 0,
    source: () => snapshot.citationsBySource.get(id)?.length ?? 0,
  };
  return counts[kind]();
};

const specsOf = (kind: MergeKind) =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a kind's specs are only given rows of that kind
  Object.entries(FIELDS[kind]) as [MergeField, FieldSpec<unknown>][];

const saidBy = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  ids: readonly string[]
): { field: MergeField; columns: readonly string[]; says: string[] }[] => {
  const rows = rowsOfKind(snapshot, kind);
  return specsOf(kind).map(([field, spec]) => ({
    columns: spec.columns.map(String),
    field,
    says: ids.map((id) => {
      const row = rows.get(id);
      return row ? spec.read(row, snapshot) : "";
    }),
  }));
};

/** The columns a field of a record takes. */
export const columnsOf = (
  kind: MergeKind,
  field: MergeField
): readonly string[] =>
  specsOf(kind)
    .find(([name]) => name === field)?.[1]
    .columns.map(String) ?? [];

/** What one record says in each of its fields; empty where nothing. */
export const saysOf = <K extends MergeKind>(
  snapshot: TreeSnapshot,
  kind: K,
  row: MergeRows[K]
): ReadonlyMap<MergeField, string> =>
  new Map(
    specsOf(kind).map(([field, spec]) => [field, spec.read(row, snapshot)])
  );

const distinct = (says: readonly string[]): Set<string> =>
  new Set(says.filter(Boolean));

/** The records with the one to keep first: the most used, then the oldest. */
export const keepFirst = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  ids: readonly string[]
): string[] => {
  const saidCount = new Map<string, number>(ids.map((id) => [id, 0]));
  for (const { says } of saidBy(snapshot, kind, ids)) {
    for (const [index, id] of ids.entries()) {
      if (says[index]) {
        saidCount.set(id, (saidCount.get(id) ?? 0) + 1);
      }
    }
  }
  const weight = (id: string): number =>
    referencesTo(snapshot, kind, id) +
    linksOf(snapshot, kind, id) +
    (saidCount.get(id) ?? 0);
  return [...ids].toSorted(
    (a, b) => weight(b) - weight(a) || a.localeCompare(b)
  );
};

/** Days a citation's date leaves open; the closer one says more. */
const openDays = ({ dateSortMin, dateSortMax }: Citation): number =>
  dateSortMin === null || dateSortMax === null
    ? Number.POSITIVE_INFINITY
    : dateSortMax - dateSortMin;

/** The records are named with the one that is kept first. */
const suggestedChoice = (
  snapshot: TreeSnapshot,
  field: MergeField,
  ids: readonly string[],
  says: readonly string[]
): string => {
  const speaking = ids.filter((_, index) => says[index]);
  const [first = ids[0] ?? ""] = speaking;
  if (field === "parent") {
    const levels = (id: string): number =>
      chainLength(says[ids.indexOf(id)] ?? "");
    return speaking.toSorted((a, b) => levels(b) - levels(a))[0] ?? first;
  }
  if (field === "date") {
    const open = (id: string): number => {
      const citation = snapshot.citations.get(id);
      return citation ? openDays(citation) : Number.POSITIVE_INFINITY;
    };
    let closest = first;
    for (const id of speaking) {
      if (open(id) < open(closest)) {
        closest = id;
      }
    }
    return closest;
  }
  return first;
};

/** Every field of the records; `ids` names the one to keep first. */
export const compareRecords = (
  snapshot: TreeSnapshot,
  kind: MergeKind,
  ids: readonly string[]
): ComparedField[] =>
  saidBy(snapshot, kind, ids).map(({ columns, field, says }) => ({
    choice: suggestedChoice(snapshot, field, ids, says),
    columns,
    differs: distinct(says).size > 1,
    field,
    says,
  }));

/** The record whose value leads: the one chosen, if it is still taken. */
export const leadingRecord = (
  { choice, field }: ComparedField,
  ids: readonly string[],
  choices: Partial<Record<MergeField, string>> = {}
): string => {
  const chosen = choices[field];
  return chosen && ids.includes(chosen) ? chosen : choice;
};

/** A value that leads nowhere after the merge: which record had said it. */
export interface UnchosenValue {
  field: MergeField;
  id: string;
}

/**
 * What the records say beyond the values chosen, each once. Left out is what
 * the choice says as well (a shorter way of saying where a place lies).
 */
export const unchosenValues = (
  compared: readonly ComparedField[],
  ids: readonly string[],
  chosenOf: (field: ComparedField) => string
): UnchosenValue[] =>
  compared.flatMap((entry) => {
    const { field, says } = entry;
    const chosen = says[ids.indexOf(chosenOf(entry))] ?? "";
    const seen = new Set(["", chosen]);
    return ids.flatMap((id, index) => {
      const value = says[index] ?? "";
      if (
        seen.has(value) ||
        (field === "parent" && !addsToChain(value, chosen))
      ) {
        return [];
      }
      seen.add(value);
      return [{ field, id }];
    });
  });

/** A name as it is compared: no case, accents or punctuation. */
export const plainName = (name: string | null | undefined): string =>
  normalizeName(name ?? "");
