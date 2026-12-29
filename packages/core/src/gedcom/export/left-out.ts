import type { TreeSnapshot } from "../../snapshot/types";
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

const pointersOf = (record: GedcomNode): string[] =>
  record.children.flatMap((child) => [
    ...(child.pointer === undefined ? [] : [child.pointer]),
    ...pointersOf(child),
  ]);

/**
 * The records of a file without the living, without what only those left out
 * use: their pictures, the sources they are cited from, their shared notes.
 * A picture or a source nothing uses is nobody's and stays.
 */
export const withoutUnreached = (
  ctx: ExportContext,
  records: readonly GedcomNode[],
  sharedNotes: readonly GedcomNode[]
): GedcomNode[] => {
  const inUse = new Set<string | undefined>([
    ...[...mediaInUse(ctx.snapshot)].map((id) => xrefOf(ctx, "media", id)),
    ...[...sourcesInUse(ctx.snapshot)].map((id) => xrefOf(ctx, "source", id)),
    ...sharedNotes.map((note) => note.xref),
  ]);
  const waiting = new Map<string, GedcomNode>();
  const reached: GedcomNode[] = [];
  for (const record of records) {
    if (record.xref !== undefined && inUse.has(record.xref)) {
      waiting.set(record.xref, record);
    } else {
      reached.push(record);
    }
  }
  // Grows while it is walked: what a reached record points at is reached too.
  for (const record of reached) {
    for (const pointer of pointersOf(record)) {
      const target = waiting.get(pointer);
      if (target) {
        waiting.delete(pointer);
        reached.push(target);
      }
    }
  }
  const unreached = new Set(waiting.values());
  return records.filter((record) => !unreached.has(record));
};
