import { identityOf } from "../../ids";
import type { Identified } from "../../ids";
import { stampNode } from "../shared/stamps.ts";
import { node } from "../syntax/index.ts";
import type { GedcomNode } from "../syntax/index.ts";
import { hasExtension, isModern } from "./context.ts";
import type { ExportContext } from "./context.ts";

interface Stamped {
  createdAt: number;
  updatedAt: number;
  extensions: Parameters<typeof hasExtension>[0];
}

/**
 * `CHAN` of a record from its own timestamps, and `CREA` once it was
 * changed after it was created. A change date the import could not read
 * (one with a note, say) is kept and wins. A record that came from a file
 * without a change date and was not touched since gets none: the time of
 * the import says nothing about the record.
 */
export const stampNodes = (ctx: ExportContext, row: Stamped): GedcomNode[] => {
  const nodes: GedcomNode[] = [];
  const isChanged = row.createdAt !== row.updatedAt;
  if (!isChanged && ctx.importTimes.has(row.updatedAt)) {
    return [];
  }
  if (isChanged && !hasExtension(row.extensions, "CREA")) {
    nodes.push(stampNode("CREA", row.createdAt, isModern(ctx)));
  }
  if (!hasExtension(row.extensions, "CHAN")) {
    nodes.push(stampNode("CHAN", row.updatedAt, isModern(ctx)));
  }
  return nodes;
};

/**
 * `UID` of a record, which every record leaves with (`identityOf`). An own
 * id is a UUIDv7, the form GEDCOM 7 asks for; a 5.5.1 file gets `_UID`.
 */
export const uidNode = (row: Identified): GedcomNode =>
  node("UID", identityOf(row));
