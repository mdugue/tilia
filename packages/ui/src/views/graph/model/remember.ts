import type { TreeSnapshot } from "@urahn/core";

import { buildGraphModel } from "./build";
import type { GraphModel, GraphModelOptions } from "./types";

/*
 * The model of a tree that was shown before is the same object when it is
 * shown again, as long as the data is the same. Its layout is remembered
 * by it (`view/use-graph-layout.ts`), so a tree that is come back to stands
 * there at once, and a page can close into its place on it (docs/adr/009).
 */
const models = new WeakMap<TreeSnapshot, Map<string, GraphModel>>();

/** A way back needs the last tree or two; the rest is let go. */
const KEPT = 8;

const keyOf = (options: GraphModelOptions): string =>
  JSON.stringify([
    options.focusId,
    options.up,
    options.down,
    [...(options.expanded ?? [])].toSorted(),
    options.includeSiblings === true,
    options.includePartners === true,
    options.editing === true,
    options.locale,
  ]);

export const graphModelOf = (
  snapshot: TreeSnapshot,
  options: GraphModelOptions
): GraphModel => {
  const known = models.get(snapshot) ?? new Map<string, GraphModel>();
  models.set(snapshot, known);
  const key = keyOf(options);
  const model = known.get(key) ?? buildGraphModel(snapshot, options);
  // Moved to the end: the first entry is the one not asked for the longest.
  known.delete(key);
  known.set(key, model);
  const [oldest] = known.keys();
  if (known.size > KEPT && oldest !== undefined) {
    known.delete(oldest);
  }
  return model;
};
