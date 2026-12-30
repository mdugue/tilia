import { afterEach, expect, test } from "bun:test";

import { addPlace, openTreeStore } from "@urahn/core";
import type { MergeWords, OpenProject } from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

import { refresh, useApp } from "../../../../state/app";
import { storeMerges } from "../actions";

const WORDS: MergeWords = { note: () => "Zusammengeführt" };

afterEach(() => {
  useApp.setState({ draft: null, project: null, store: null });
});

test("pressing twice merges once", async () => {
  const db = createBunSqliteTestAdapter();
  const store = await openTreeStore(db, { name: "Test" });
  const project: OpenProject = {
    db,
    media: createMemoryMediaStore(),
    ref: { id: "test", location: "opfs", name: "Test" },
  };
  useApp.setState({ draft: null, project, store });
  const { keepId, otherId } = await store.write((tx) => ({
    keepId: addPlace(tx, { name: "Köln", type: "city" }),
    otherId: addPlace(tx, { name: "Cologne", type: "village" }),
  }));
  await refresh();
  const snapshot = await store.snapshot();
  const press = async () =>
    await storeMerges(
      snapshot,
      [{ choices: {}, keepId, kind: "place", otherIds: [otherId] }],
      WORDS,
      "Köln"
    );
  expect(await Promise.all([press(), press()])).toEqual([true, false]);
  const after = await store.snapshot();
  expect(after.placeNamesByPlace.get(keepId)?.map(({ name }) => name)).toEqual([
    "Cologne",
  ]);
});
