import { pushTo } from "../../collections";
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
