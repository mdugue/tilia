import type { TreeStore } from "@urahn/core";
import { useCallback, useSyncExternalStore } from "react";

import type { ResearchAdapter } from "../research/types";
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

/** The search for a person, if one was started since the project is open. */
export const startedFind = (store: TreeStore, personId: string) =>
  finds.get(store)?.get(personId);

/** What a search has come to, kept up to date while it runs. */
export const useFindState = (find: Find) => {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = find.subscribe(onChange);
      return () => {
        subscription.unsubscribe();
      };
    },
    [find]
  );
  return useSyncExternalStore(subscribe, () => find.getSnapshot());
};

export const useFind = (
  store: TreeStore,
  adapter: ResearchAdapter,
  personId: string
) => {
  const find = findFor(store, adapter, personId);
  return { find, state: useFindState(find) };
};
