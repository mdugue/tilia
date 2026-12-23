import { describe, expect, test } from "bun:test";

import { getTableName } from "drizzle-orm";

import { createDemoTree } from "../../demo";
import { mergeOf, mergeRecords } from "../../duplicates";
import { families, familyChildren, mediaItems } from "../../schema";
import { loadRows } from "../../snapshot";
import type { TreeRows, TreeSnapshot } from "../../snapshot";
import { createBunSqliteTestAdapter } from "../../testing";
import { ChildTies } from "../child-ties";
import {
  addEvent,
  addNote,
  addPerson,
  addPlace,
  deleteFamily,
  deleteMedia,
  deletePerson,
  deletePlace,
  deleteRepository,
  deleteSource,
  linkMedia,
} from "../commands";
import { applyActions, diffRows, recordAction } from "../draft";
import { mergePersons } from "../merge";
import { mergeFamilies } from "../merge-families";
import { BELONGINGS, MENTIONS, sqlColumn } from "../relations";
import { openTreeStore } from "../store";
import { DOMAIN_TABLES, tableInfo } from "../tables";
import type { Tx } from "../tx";

const setup = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  await store.write((tx) => {
    const picture = {
      byteSize: 1,
      fileExtension: "png",
      mimeType: "image/png",
    };
    const original = tx.insert(mediaItems, { ...picture, sha256: "a" });
    tx.insert(mediaItems, {
      ...picture,
      derivedFromId: original,
      sha256: "b",
    });
  });
  return store;
};

/** The columns that name the row they point at in another one: no reference. */
const KEEPS_NO_REFERENCE = new Set(["gedcomXref", "govId", "uid"]);

/** Every live row that points at a row which is not there, as text. */
const pointingNowhere = ({ meta: _meta, ...tables }: TreeRows): string[] => {
  const live = new Set(
    Object.values(tables).flatMap((rows) => rows.map((row) => row.id))
  );
  return Object.entries(tables).flatMap(([table, rows]) =>
    rows.flatMap((row) =>
      Object.entries(row).flatMap(([column, value]) =>
        column.endsWith("Id") &&
        !KEEPS_NO_REFERENCE.has(column) &&
        typeof value === "string" &&
        !live.has(value)
          ? [`${table}.${column}`]
          : []
      )
    )
  );
};

/** A note and a picture at everything, so that all of it can be left behind. */
const annotate = (tx: Tx, rows: TreeRows): void => {
  const [picture] = rows.media;
  const records = [
    ["person", rows.persons],
    ["name", rows.names],
    ["family", rows.families],
    ["family_child", rows.familyChildren],
    ["event", rows.events],
    ["place", rows.places],
    ["source", rows.sources],
    ["citation", rows.citations],
    ["repository", rows.repositories],
    ["media", rows.media],
  ] as const;
  for (const [kind, list] of records) {
    for (const { id } of list) {
      addNote(tx, { id, kind }, "x");
      if (picture) {
        linkMedia(tx, picture.id, { id, kind });
      }
    }
  }
};

const DELETES: [
  string,
  (rows: TreeRows) => readonly { id: string }[],
  (tx: Tx, id: string) => void,
][] = [
  ["person", (rows) => rows.persons, deletePerson],
  ["family", (rows) => rows.families, deleteFamily],
  ["place", (rows) => rows.places, deletePlace],
  ["source", (rows) => rows.sources, deleteSource],
  ["repository", (rows) => rows.repositories, deleteRepository],
  ["media item", (rows) => rows.media, deleteMedia],
];

describe("what points at a deleted record", () => {
  test.each(DELETES)("nothing is left of a %s", async (_name, of, remove) => {
    const store = await setup();
    const before = await loadRows(store.db);
    await store.write((tx) => {
      annotate(tx, before);
    });
    expect(pointingNowhere(before)).toEqual([]);
    await store.write((tx) => {
      for (const { id } of of(before).slice(0, 12)) {
        remove(tx, id);
      }
    });
    const left = pointingNowhere(await loadRows(store.db));
    expect([...new Set(left)]).toEqual([]);
  });
});

/** Columns that name something other than a row: a list outside the tree. */
const NO_REFERENCE = new Set(["gov_id"]);

test("every column that names another row says what happens without it", () => {
  const known = new Set(
    [...BELONGINGS, ...MENTIONS].map(
      ({ column, table }) =>
        `${getTableName(table)}.${sqlColumn(table, column)}`
    )
  );
  const columns = DOMAIN_TABLES.flatMap((table) =>
    tableInfo(table)
      .columns.filter((name) => name.endsWith("_id") && !NO_REFERENCE.has(name))
      .map((name) => `${getTableName(table)}.${name}`)
  );
  expect([...known].toSorted()).toEqual(columns.toSorted());
});

test("one pass over the list is enough: owners come before what is theirs", () => {
  const last = new Map(BELONGINGS.map(({ table }, at) => [table, at]));
  const late = BELONGINGS.filter(
    ({ of, table }, at) => of !== table && (last.get(of) ?? -1) > at
  );
  expect(late).toEqual([]);
});

test("a deleted record is no longer found, nor what was written about it", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const { personId, placeId } = await store.write((tx) => {
    const place = addPlace(tx, { name: "Quellwinkel" });
    const person = addPerson(tx, { name: { given: "Else", surname: "Horn" } });
    const birth = addEvent(tx, {
      placeId: place,
      principalId: person,
      type: "birth",
    });
    addNote(tx, { id: birth, kind: "event" }, "Zwillingsgeburt");
    return { personId: person, placeId: place };
  });
  expect(await store.search("Quellwinkel")).toHaveLength(2);
  await store.write((tx) => {
    deletePlace(tx, placeId);
  });
  expect(await store.search("Quellwinkel")).toEqual([]);
  expect(await store.search("Zwillingsgeburt")).toHaveLength(1);
  await store.write((tx) => {
    deletePerson(tx, personId);
  });
  expect(await store.search("Zwillingsgeburt")).toEqual([]);
});

test("a draft shows what deleting will do to the stored rows", async () => {
  const store = await setup();
  const stored = await store.rows();
  for (const [name, of, remove] of DELETES) {
    const [record] = of(stored);
    const { action } = recordAction((tx) => {
      remove(tx, record?.id ?? "");
    }, 1);
    const shown = applyActions(stored, [action]);
    expect([name, pointingNowhere(shown)]).toEqual([name, []]);
    expect(diffRows(stored, shown, [action]).size).toBe(1);
  }
});

/** Another family of the first couple with a child, with the same child. */
const familyTwice = (tx: Tx, snapshot: TreeSnapshot): void => {
  const [child] = [...snapshot.families.keys()].flatMap(
    (id) => snapshot.childrenByFamily.get(id)?.slice(0, 1) ?? []
  );
  const familyId = tx.insert(families, { type: "unknown" });
  const rowId = tx.insert(familyChildren, {
    childId: child?.childId ?? "",
    familyId,
  });
  addNote(tx, { id: familyId, kind: "family" }, "Zweitschrift");
  addNote(tx, { id: rowId, kind: "family_child" }, "Zweitschrift");
};

const MERGES: [string, (tx: Tx, snapshot: TreeSnapshot) => void][] = [
  [
    "persons",
    (tx, snapshot) => {
      const [first = "", second = ""] = [...snapshot.persons.values()]
        .filter(({ sex }) => sex === "F")
        .map(({ id }) => id);
      mergePersons(tx, snapshot, first, second, new ChildTies());
    },
  ],
  [
    "families with the same child",
    (tx, snapshot) => {
      const [child] = [...snapshot.families.keys()].flatMap(
        (id) => snapshot.childrenByFamily.get(id)?.slice(0, 1) ?? []
      );
      const [first = "", second = ""] = (
        snapshot.familiesByChild.get(child?.childId ?? "") ?? []
      ).map((row) => row.familyId);
      mergeFamilies(tx, snapshot, first, [second], new ChildTies());
    },
  ],
  ...(["place", "source", "repository"] as const).map(
    (kind): (typeof MERGES)[number] => [
      `${kind} records`,
      (tx, snapshot) => {
        const records = {
          place: snapshot.places,
          repository: snapshot.repositories,
          source: snapshot.sources,
        }[kind];
        // A place cannot become one with a place around it.
        const ids = [...records.keys()]
          .filter((id) => !snapshot.placeChildren.has(id))
          .slice(0, 2);
        mergeRecords(tx, snapshot, [mergeOf(snapshot, kind, ids)], {
          note: () => "",
        });
      },
    ]
  ),
];

test.each(MERGES)("merged %s leave nothing behind", async (_name, merge) => {
  const store = await setup();
  const before = await store.rows();
  await store.write((tx) => {
    annotate(tx, before);
  });
  const first = await store.snapshot();
  await store.write((tx) => {
    familyTwice(tx, first);
  });
  const snapshot = await store.snapshot();
  await store.write((tx) => {
    merge(tx, snapshot);
  });
  expect([...new Set(pointingNowhere(await store.rows()))]).toEqual([]);
});
