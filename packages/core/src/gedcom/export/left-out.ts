import { pushTo } from "../../collections";
import { normalizeName } from "../../phonetics";
import type { TreeSnapshot } from "../../snapshot/types";
import { EXTENSION_TABLES } from "../kept.ts";
import type { GedcomNode } from "../syntax/index.ts";
import { xrefOf } from "./context.ts";
import type { ExportContext } from "./context.ts";

const mediaInUse = (snapshot: TreeSnapshot): Set<string> => {
  const ids = new Set(snapshot.mediaLinksByMedia.keys());
  for (const { primaryMediaId } of snapshot.persons.values()) {
    if (primaryMediaId) {
      ids.add(primaryMediaId);
    }
  }
  return ids;
};

const sourcesInUse = (snapshot: TreeSnapshot): Set<string> => {
  const ids = new Set<string>();
  for (const [sourceId, citations] of snapshot.citationsBySource) {
    const isCited = citations.some((citation) =>
      snapshot.citationLinksByCitation.has(citation.id)
    );
    if (isCited) {
      ids.add(sourceId);
    }
  }
  return ids;
};

interface Pointing {
  pointer?: string;
  children?: readonly Pointing[];
}

const pointersOf = (nodes: readonly Pointing[]): string[] =>
  nodes.flatMap(({ children = [], pointer }) => [
    ...(pointer === undefined ? [] : [pointer]),
    ...pointersOf(children),
  ]);

/** What the structures kept as another program wrote them point at. */
const keptPointers = (snapshot: TreeSnapshot): string[] =>
  EXTENSION_TABLES.flatMap(([, rowsOf]) =>
    [...rowsOf(snapshot)].flatMap((row) => pointersOf(row.extensions ?? []))
  );

/**
 * The records of other programs without those that name somebody left out.
 * What names such a record goes with it, and pointers to it with them.
 */
export const withoutLeftOut = (
  ctx: ExportContext,
  foreign: readonly GedcomNode[]
): GedcomNode[] => {
  const { excludedXrefs } = ctx;
  const kept = foreign.filter(
    (record) =>
      !pointersOf([record]).some((pointer) => excludedXrefs.has(pointer))
  );
  if (kept.length === foreign.length) {
    return kept;
  }
  const remaining = new Set(kept);
  for (const record of foreign) {
    if (record.xref !== undefined && !remaining.has(record)) {
      excludedXrefs.add(record.xref);
    }
  }
  return withoutLeftOut(ctx, kept);
};

/** Records a file without the living starts from, beside the people in it. */
export interface OtherRecords {
  header: GedcomNode;
  sharedNotes: readonly GedcomNode[];
  /** All records of other programs, also those that name somebody left out. */
  foreign: readonly GedcomNode[];
}

/**
 * The records of a file without the living, without what only those left out
 * use: their pictures, the sources they are cited from with the archives
 * these lie in and their shared notes. A picture or a source nothing uses is
 * nobody's and stays.
 */
export const withoutUnreached = (
  ctx: ExportContext,
  records: readonly GedcomNode[],
  { foreign, header, sharedNotes }: OtherRecords
): GedcomNode[] => {
  const { snapshot, xrefs } = ctx;
  const shared = new Set([
    ...xrefs.media.values(),
    ...xrefs.source.values(),
    ...xrefs.repository.values(),
    ...foreign.map((record) => record.xref),
  ]);
  const inUse = new Set<string | undefined>([
    ...[...mediaInUse(snapshot)].map((id) => xrefOf(ctx, "media", id)),
    ...[...sourcesInUse(snapshot)].map((id) => xrefOf(ctx, "source", id)),
    ...[...snapshot.sources.values()].map((source) =>
      xrefOf(ctx, "repository", source.repositoryId)
    ),
    ...sharedNotes.map((note) => note.xref),
    ...[...keptPointers(snapshot), ...pointersOf(foreign)].filter((pointer) =>
      shared.has(pointer)
    ),
  ]);
  const waiting = new Map<string, GedcomNode[]>();
  const reached: GedcomNode[] = [header];
  for (const record of records) {
    if (record.xref !== undefined && inUse.has(record.xref)) {
      pushTo(waiting, record.xref, record);
    } else {
      reached.push(record);
    }
  }
  // Grows while it is walked: what a reached record points at is reached too.
  for (const record of reached) {
    for (const pointer of pointersOf([record])) {
      reached.push(...(waiting.get(pointer) ?? []));
      waiting.delete(pointer);
    }
  }
  const unreached = new Set([...waiting.values()].flat());
  return records.filter((record) => !unreached.has(record));
};

/** Given names by the last word of a surname they stand with. */
type FullNames = Map<string, Set<string>>;

/** Shorter words are initials, which name nobody. */
const MIN_NAME_LENGTH = 2;

const wordsOf = (text: string | null): string[] =>
  normalizeName(text ?? "")
    .split(" ")
    .filter((word) => word.length >= MIN_NAME_LENGTH);

/** Under every surname a person has had, all their given names. */
const addFullNames = (
  names: FullNames,
  snapshot: TreeSnapshot,
  personId: string
): void => {
  const all = snapshot.namesByPerson.get(personId) ?? [];
  const given = all.flatMap((name) => wordsOf(name.given));
  for (const { surname } of all) {
    const last = wordsOf(surname).at(-1);
    if (last !== undefined) {
      const known = names.get(last) ?? new Set();
      for (const word of given) {
        known.add(word);
      }
      names.set(last, known);
    }
  }
};

/** Titles, and the names picture files had: "hochzeit-lena-wolf.jpg". */
const TITLE_TAGS: ReadonlySet<string> = new Set(["TITL", "_ONAME"]);

const titlesIn = (nodes: readonly GedcomNode[]): string[] =>
  nodes.flatMap(({ children, tag, value }) => [
    ...(value && TITLE_TAGS.has(tag) ? [value] : []),
    ...titlesIn(children),
  ]);

/**
 * The titles that name somebody left out by given name and surname. One that
 * fits somebody who is in the file too is taken to mean them.
 */
export const titlesNaming = (
  ctx: ExportContext,
  records: readonly GedcomNode[]
): string[] => {
  const leftOut: FullNames = new Map();
  const written: FullNames = new Map();
  for (const id of ctx.snapshot.persons.keys()) {
    const names = ctx.xrefs.person.has(id) ? written : leftOut;
    addFullNames(names, ctx.snapshot, id);
  }
  return [...new Set(titlesIn(records))].filter((title) => {
    const words = new Set(wordsOf(title));
    return [...words].some((surname) =>
      [...(leftOut.get(surname) ?? [])].some(
        (given) => words.has(given) && !written.get(surname)?.has(given)
      )
    );
  });
};
