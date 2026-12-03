import { createDemoTree, displayName, openTreeStore } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

export const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { homePersonId } = await createDemoTree(store);
  return { homePersonId, snapshot: await store.snapshot() };
};

export const idByName = (snapshot: TreeSnapshot, name: string): string => {
  for (const id of snapshot.persons.keys()) {
    if (displayName(snapshot, id) === name) {
      return id;
    }
  }
  throw new Error(`No demo person named ${name}`);
};
