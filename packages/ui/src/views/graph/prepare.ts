import type { TreeSnapshot } from "@urahn/core";

import { currentLocale } from "../../i18n";
import { currentRoute, isTreeEdit } from "../../state/router";
import { graphModelOf } from "./model/remember";
import { graphOptions, useGraphView } from "./view/state";
import { prepareLayout } from "./view/use-graph-layout";

/**
 * Works out the tree a person's address shows before anyone is there, so
 * the tree stands with its page and the page left for it can close into
 * the person's box (docs/adr/009). Asked for on a tree page (a chart),
 * it is the tree that page's address gives, which a change of variant
 * keeps; elsewhere the address will name nothing but the person, and the
 * tree is the one the stored switches give.
 */
export const prepareGraph = async (
  snapshot: TreeSnapshot,
  focusId: string
): Promise<void> => {
  const route = currentRoute();
  const here = route.view === "family" ? route : null;
  const stored = useGraphView.getState();
  const look = {
    expanded: here?.open ? new Set(here.open) : undefined,
    includePartners: here?.partners ?? stored.includePartners,
    includeSiblings: here?.siblings ?? stored.includeSiblings,
  };
  const editing = here !== null && isTreeEdit(here);
  await prepareLayout(
    graphModelOf(
      snapshot,
      graphOptions(focusId, look, editing, currentLocale())
    )
  );
};
