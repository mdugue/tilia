import { expect, test } from "bun:test";

import type { DatabaseAdapter, UrahnPlatform } from "../../ports";
import { addPerson, openTreeStore } from "../../store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import {
  compareWithArchive,
  exportUrahnArchive,
  readUrahnArchive,
  readUrahnManifest,
  treeStateOf,
} from "../urahn";

const copies: Pick<UrahnPlatform, "openDatabaseCopy"> = {
  openDatabaseCopy: async (sqlite) =>
    await Promise.resolve(createBunSqliteTestAdapter(sqlite)),
};

const media = createMemoryMediaStore();

const pack = async (db: DatabaseAdapter): Promise<Uint8Array> =>
  await exportUrahnArchive({ db, media, name: "Lindner" });

const addSomeone = async (db: DatabaseAdapter, given: string) => {
  const store = await openTreeStore(db);
  await store.write((tx) => {
    addPerson(tx, { name: { given } });
  });
};

/** A project and a copy of it, as a file read on another device. */
const twoCopies = async () => {
  const here = createBunSqliteTestAdapter();
  await addSomeone(here, "Sabine");
  const { sqlite } = await readUrahnArchive(await pack(here));
  return { here, there: createBunSqliteTestAdapter(sqlite) };
};

test("the manifest names the tree the file holds", async () => {
  const { here } = await twoCopies();
  const manifest = readUrahnManifest(await pack(here));
  const { treeId } = await treeStateOf(here);
  expect(manifest.treeId).toBe(treeId);
});

test("a file of the same state is the same", async () => {
  const { here, there } = await twoCopies();
  expect(await compareWithArchive(copies, here, await pack(there))).toBe(
    "same"
  );
});

test("a file that went on is newer, the project it left is older", async () => {
  const { here, there } = await twoCopies();
  await addSomeone(there, "Kurt");
  expect(await compareWithArchive(copies, here, await pack(there))).toBe(
    "newer"
  );
  expect(await compareWithArchive(copies, there, await pack(here))).toBe(
    "older"
  );
});

test("a file and a project that both went on are apart", async () => {
  const { here, there } = await twoCopies();
  await addSomeone(there, "Kurt");
  await addSomeone(here, "Erika");
  expect(await compareWithArchive(copies, here, await pack(there))).toBe(
    "apart"
  );
});

test("a file whose newest step was undone elsewhere is apart, not older", async () => {
  const { here, there } = await twoCopies();
  await addSomeone(here, "Kurt");
  const { sqlite } = await readUrahnArchive(await pack(here));
  const elsewhere = createBunSqliteTestAdapter(sqlite);
  const store = await openTreeStore(elsewhere);
  await store.undo();
  expect(await compareWithArchive(copies, here, await pack(elsewhere))).toBe(
    "apart"
  );
  // Undone here instead, the file holds a step this side took back.
  const hereStore = await openTreeStore(here);
  await hereStore.undo();
  expect(await compareWithArchive(copies, here, await pack(there))).toBe(
    "same"
  );
});
