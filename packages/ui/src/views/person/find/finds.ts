import type { ResearchAdapter, TreeStore } from "@urahn/core";
import { useCallback, useSyncExternalStore } from "react";

import { createFind } from "./machine";
import type { Find } from "./machine";

/*
 * The searches of an open project, by person. A search takes a minute or
 * two and costs money, so it goes on while another page is read, and what
 * it found is still there on the way back. It ends with the project.
 */
const finds = new WeakMap<TreeStore, Map<string, Find>>();

const findFor = (
  store: TreeStore,
  adapter: ResearchAdapter,
  personId: string
): Find => {
  const ofProject = finds.get(store) ?? new Map<string, Find>();
  finds.set(store, ofProject);
  const find = ofProject.get(personId) ?? createFind(adapter);
  ofProject.set(personId, find);
  return find;
};

export const useFind = (
  store: TreeStore,
  adapter: ResearchAdapter,
  personId: string
) => {
  const find = findFor(store, adapter, personId);
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = find.subscribe(onChange);
      return () => {
        subscription.unsubscribe();
      };
    },
    [find]
  );
  const state = useSyncExternalStore(subscribe, () => find.getSnapshot());
  return { find, state };
};
