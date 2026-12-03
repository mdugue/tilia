import type { TreeSnapshot } from "@tilia/core";

import { graphModelOf } from "./model/remember";
import { graphOptions, useGraphView } from "./view/state";
import { prepareLayout } from "./view/use-graph-layout";

/**
 * Works out the tree a person's address shows before anyone is there, so
 * the tree stands with its page and the page left for it can close into
 * the person's box (docs/adr/009). The address names nothing but the
 * person, so the tree is the one the stored switches give.
 */
export const prepareGraph = async (
  snapshot: TreeSnapshot,
  focusId: string
): Promise<void> => {
  await prepareLayout(
    graphModelOf(snapshot, graphOptions(focusId, useGraphView.getState()))
  );
};
