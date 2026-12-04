// Writes the small demo family as a GEDCOM file, the file the tutorial opens.
import {
  createDemoTree,
  DEMO_PROJECT_NAME,
  exportGedcom,
  openTreeStore,
} from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

export const demoGedcom = async (): Promise<Uint8Array> => {
  const db = createBunSqliteTestAdapter();
  const store = await openTreeStore(db, { name: DEMO_PROJECT_NAME });
  await createDemoTree(store, {});
  const snapshot = await store.snapshot();
  await db.close();
  return exportGedcom(snapshot, { version: "5.5.1", sourceSystem: "Ancestry" })
    .bytes;
};
