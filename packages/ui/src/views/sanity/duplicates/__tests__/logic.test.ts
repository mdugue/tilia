import { describe, expect, test } from "bun:test";

import {
  addPlace,
  addSource,
  findDuplicates,
  openTreeStore,
  setKeptApart,
} from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import {
  apartEntriesOf,
  certainFinds,
  duplicateRows,
  entriesOf,
  mergesOf,
  searchEntries,
} from "../logic";
import { nameOfRecord } from "../words";

const tree = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const land = addPlace(tx, { name: "Deutschland" });
    return {
      sources: [
        addSource(tx, { title: "Kirchenbuch Lindenau" }),
        addSource(tx, { title: "Kirchenbuch Lindenau" }),
      ],
      villages: [
        addPlace(tx, { name: "Lindenau", parentId: land }),
        addPlace(tx, { name: "Lindenau", parentId: land }),
      ],
    };
  });
  const list = async () => {
    const snapshot = await store.snapshot();
    const nameOf = (kind: string, id: string): string =>
      kind === "place" || kind === "source"
        ? nameOfRecord(snapshot, kind, id)
        : "";
    return {
      apart: apartEntriesOf(snapshot, nameOf),
      entries: entriesOf(findDuplicates(snapshot), [], nameOf),
      snapshot,
    };
  };
  return { ids, list, store };
};

describe("the list of duplicates", () => {
  test("stands by kind, and every word of a search counts", async () => {
    const { list } = await tree();
    const { entries } = await list();
    expect(
      duplicateRows(entries).map((row) =>
        row.type === "header" ? `${row.kind} ${row.count}` : row.entry.type
      )
    ).toEqual(["place 1", "find", "source 1", "find"]);
    expect(
      searchEntries(entries, "lindenau deutsch").map(({ kind }) => kind)
    ).toEqual(["place"]);
    expect(searchEntries(entries, " ")).toHaveLength(2);
  });

  test("what is certain can be merged at once", async () => {
    const { ids, list } = await tree();
    const { entries, snapshot } = await list();
    const certain = certainFinds(entries);
    expect(certain.map(({ kind }) => kind)).toEqual(["place"]);
    const [merge] = mergesOf(snapshot, certain);
    expect(
      [merge?.keepId ?? "", ...(merge?.otherIds ?? [])].toSorted()
    ).toEqual(ids.villages.toSorted());
  });

  test("records called different move to a list of their own", async () => {
    const { ids, list, store } = await tree();
    const { snapshot } = await list();
    await store.write((tx) => {
      setKeptApart(tx, snapshot, ids.sources, true);
    });
    const { apart, entries } = await list();
    expect(apart.map(({ kind, names }) => [kind, ...names])).toEqual([
      ["source", "Kirchenbuch Lindenau", "Kirchenbuch Lindenau"],
    ]);
    expect(entries.map(({ kind }) => kind)).toEqual(["place"]);
  });
});
