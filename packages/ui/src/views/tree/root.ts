import { META_KEYS } from "@tilia/core";
import { useEffect } from "react";

import { setTreeRoot, useApp, useSnapshot } from "../../state/app";
import { currentRoute, navigate, useRoute } from "../../state/router";
import type { TreeMode } from "../../state/router";

/** The header the tree variants share (`Page.headerName`). */
export const TREE_HEADER = "tree-header";

export const useTreeMode = (): TreeMode => {
  const route = useRoute();
  return route.view === "tree" ? (route.mode ?? "graph") : "graph";
};

/**
 * The person the tree page is built around: the one the link names, else
 * the one last shown, else the home person. A linked person becomes the
 * remembered one, so the page reopens where it was left.
 */
export const useTreeRootId = (): string | null => {
  const snapshot = useSnapshot();
  const route = useRoute();
  const stored = useApp((state) => state.treeRootId);
  const linked = route.view === "tree" ? route.id : undefined;
  const linkedId = linked && snapshot.persons.has(linked) ? linked : null;
  useEffect(() => {
    if (linkedId && linkedId !== stored) {
      setTreeRoot(linkedId);
    }
  }, [linkedId, stored]);
  const [first] = snapshot.persons.keys();
  return (
    [linkedId, stored, snapshot.meta.get(META_KEYS.homePersonId), first].find(
      (id) => id !== undefined && id !== null && snapshot.persons.has(id)
    ) ?? null
  );
};

/** Builds the tree around a person, in the given or the current variant. */
export const showInTree = (personId: string, mode?: TreeMode): void => {
  const route = currentRoute();
  const current = route.view === "tree" ? route.mode : undefined;
  setTreeRoot(personId);
  navigate({ id: personId, mode: mode ?? current, view: "tree" });
};
