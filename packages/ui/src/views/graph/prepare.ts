import type { TreeSnapshot } from "@tilia/core";

import { graphModelOf } from "./model/remember";
import { GENERATIONS, useGraphView } from "./view/state";
import { prepareLayout } from "./view/use-graph-layout";

/**
 * Works out the tree a person's address shows before anyone is there, so
 * the tree stands with its page and the page left for it can close into
 * the person's box (docs/adr/009). The options are those `GraphPage`
 * builds for an address that names nothing but the person.
 */
export const prepareGraph = async (
  snapshot: TreeSnapshot,
  focusId: string
): Promise<void> => {
  const { includePartners, includeSiblings } = useGraphView.getState();
  await prepareLayout(
    graphModelOf(snapshot, {
      down: GENERATIONS.down,
      editing: false,
      focusId,
      includePartners,
      includeSiblings,
      up: GENERATIONS.up,
    })
  );
};
