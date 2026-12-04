// The demo family a tutorial starts from: as a GEDCOM file, the file the
// first tutorial opens, or as a Urahn project with its pictures and
// documents (the e2e fixture `lindner-media`), which the app imports before
// it starts when the address says `?e2e=demo`.
import {
  createDemoTree,
  DEMO_PROJECT_NAME,
  exportGedcom,
  exportUrahnArchive,
  openTreeStore,
} from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

export const demoGedcom = async (): Promise<Uint8Array> => {
  const db = createBunSqliteTestAdapter();
  const store = await openTreeStore(db, { name: DEMO_PROJECT_NAME });
  await createDemoTree(store, {});
  const snapshot = await store.snapshot();
  await db.close();
  return exportGedcom(snapshot, { version: "5.5.1", sourceSystem: "Ancestry" })
    .bytes;
};

export const demoProject = async (): Promise<Uint8Array<ArrayBuffer>> => {
  const db = createBunSqliteTestAdapter();
  const media = createMemoryMediaStore();
  const store = await openTreeStore(db, { name: DEMO_PROJECT_NAME });
  await createDemoTree(store, { files: media });
  const archive = await exportUrahnArchive({
    db,
    media,
    name: DEMO_PROJECT_NAME,
  });
  await db.close();
  return new Uint8Array(archive);
};
