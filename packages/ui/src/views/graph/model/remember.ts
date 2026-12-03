import type { TreeSnapshot } from "@tilia/core";

import { buildGraphModel } from "./build";
import type { GraphModel, GraphModelOptions } from "./types";

/*
 * The model of a tree that was shown before is the same object when it is
 * shown again, as long as the data is the same. Its layout is remembered
 * by it (`view/use-graph-layout.ts`), so a tree that is come back to stands
 * there at once, and a page can close into its place on it (docs/adr/009).
 */
const models = new WeakMap<TreeSnapshot, Map<string, GraphModel>>();

const keyOf = (options: GraphModelOptions): string =>
  JSON.stringify([
    options.focusId,
    options.up,
    options.down,
    [...(options.expanded ?? [])].toSorted(),
    options.includeSiblings === true,
    options.includePartners === true,
    options.editing === true,
  ]);

export const graphModelOf = (
  snapshot: TreeSnapshot,
  options: GraphModelOptions
): GraphModel => {
  const known = models.get(snapshot) ?? new Map<string, GraphModel>();
  models.set(snapshot, known);
  const key = keyOf(options);
  const model = known.get(key) ?? buildGraphModel(snapshot, options);
  known.set(key, model);
  return model;
};
