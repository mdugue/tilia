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

/** Records a file without the living starts from, beside the people in it. */
export interface OtherRecords {
  header: GedcomNode;
  sharedNotes: readonly GedcomNode[];
  /** Records of other programs, which nothing here can read. */
  foreign: readonly GedcomNode[];
}

/**
 * The records of a file without the living, without what only those left out
 * use: their pictures, the sources they are cited from with the archives
 * these lie in, their shared notes, and what another program keeps about
 * them (a record that names one of them goes as a whole). A picture or a
 * source nothing uses is nobody's and stays.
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
  const aboutLeftOut = new Set(
    foreign.filter((record) =>
      pointersOf([record]).some((pointer) => ctx.excludedXrefs.has(pointer))
    )
  );
  const candidates = records.filter((record) => !aboutLeftOut.has(record));
  const waiting = new Map<string, GedcomNode>();
  const reached: GedcomNode[] = [header];
  for (const record of candidates) {
    if (record.xref !== undefined && inUse.has(record.xref)) {
      waiting.set(record.xref, record);
    } else {
      reached.push(record);
    }
  }
  // Grows while it is walked: what a reached record points at is reached too.
  for (const record of reached) {
    for (const pointer of pointersOf([record])) {
      const target = waiting.get(pointer);
      if (target) {
        waiting.delete(pointer);
        reached.push(target);
      }
    }
  }
  const unreached = new Set(waiting.values());
  return candidates.filter((record) => !unreached.has(record));
};
