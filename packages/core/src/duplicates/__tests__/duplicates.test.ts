import { describe, expect, test } from "bun:test";

import { createLargeDemoTree } from "../../demo";
import { runSanityChecks } from "../../sanity";
import { citationLinks } from "../../schema";
import { citationsFor } from "../../snapshot";
import { targetKey } from "../../snapshot/types";
import type { TreeSnapshot } from "../../snapshot/types";
import {
  addCitation,
  addEvent,
  addNote,
  addPerson,
  addPlace,
  addPlaceName,
  addRepository,
  addSource,
  mergePersons,
  openTreeStore,
} from "../../store";
import type { Tx } from "../../store";
import { ChildTies } from "../../store/child-ties";
import { createBunSqliteTestAdapter } from "../../testing";
import { keptApart, pairKey, setKeptApart } from "../apart";
import { findDuplicates, namesakeOf } from "../find";
import type { DuplicateFind } from "../find";
import {
  canMergeRecords,
  mergeOf,
  mergeRecords,
  mergesInside,
  placeInside,
} from "../merge";

const WORDS = {
  note: (_kind: string, values: readonly { field: string }[]) =>
    `left: ${values.map(({ field }) => field).join(", ")}`,
};

const treeWith = async <T>(build: (tx: Tx) => T) => {
  const store = await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
  });
  const ids = await store.write(build);
  return { ids, load: async () => await store.snapshot(), store };
};

const finds = (snapshot: TreeSnapshot) =>
  findDuplicates(snapshot).finds.map(
    ({ certain, ids, kind, reason }: DuplicateFind) => ({
      certain,
      ids: ids.toSorted(),
      kind,
      reason,
    })
  );

/** A tree of the places `build` adds, with what is found in it. */
const cases = async (build: (tx: Tx) => string[]) => {
  const { ids, load } = await treeWith(build);
  const snapshot = await load();
  return {
    duplicates: findDuplicates(snapshot),
    found: finds(snapshot),
    ids,
  };
};

describe("places entered twice", () => {
  test("the same name in the same country leaves nothing to decide", async () => {
    const { found, ids } = await cases((tx) => {
      const land = addPlace(tx, { name: "Deutschland" });
      return [
        addPlace(tx, { name: "Lindenau", parentId: land }),
        addPlace(tx, { name: "lindenau ", parentId: land }),
        addPlace(tx, { name: "Lindenau", parentId: land, type: "village" }),
      ];
    });
    expect(found).toEqual([
      { certain: true, ids: ids.toSorted(), kind: "place", reason: "same" },
    ]);
  });

  test("a bare name and the same one in a country is a question", async () => {
    const { found } = await cases((tx) => {
      const land = addPlace(tx, { name: "Deutschland" });
      return [
        addPlace(tx, { name: "Lindenau" }),
        addPlace(tx, { name: "Lindenau", parentId: land }),
      ];
    });
    expect(found).toMatchObject([{ certain: false, reason: "less" }]);
  });

  test("other words, further names and spellings are questions", async () => {
    const { found } = await cases((tx) => {
      const breslau = addPlace(tx, { name: "Breslau" });
      addPlaceName(tx, breslau, { name: "Wrocław" });
      return [
        addPlace(tx, { name: "Wroclaw" }),
        addPlace(tx, { name: "Stetzsch/Dresden" }),
        addPlace(tx, { name: "Dresden Stetzsch" }),
        addPlace(tx, { name: "Grünhayn" }),
        addPlace(tx, { name: "Grünhain" }),
      ];
    });
    expect(found.map(({ reason }) => reason).toSorted()).toEqual([
      "furtherName",
      "order",
      "spelling",
    ]);
  });

  test("what speaks against it: country, kind, distance, GOV id, sound alone", async () => {
    const { found } = await cases((tx) => {
      const saxony = addPlace(tx, { name: "Sachsen" });
      const bavaria = addPlace(tx, { name: "Bayern" });
      return [
        addPlace(tx, { name: "Neustadt", parentId: saxony }),
        addPlace(tx, { name: "Neustadt", parentId: bavaria }),
        addPlace(tx, { name: "Tannberg", type: "county" }),
        addPlace(tx, { name: "Tannberg", type: "village" }),
        addPlace(tx, { lat: 51, lng: 13, name: "Aue" }),
        addPlace(tx, { lat: 52, lng: 13, name: "Aue" }),
        addPlace(tx, { govId: "A", name: "Berga" }),
        addPlace(tx, { govId: "B", name: "Berga" }),
        addPlace(tx, { name: "Altenberge" }),
        addPlace(tx, { name: "Oldenburg" }),
        addPlace(tx, { name: "Bezirk 1" }),
        addPlace(tx, { name: "Bezirk 2" }),
      ];
    });
    expect(found).toEqual([]);
  });

  test("a bare name that fits two places is a question in both", async () => {
    const { found } = await cases((tx) => {
      const saxony = addPlace(tx, { name: "Sachsen" });
      const bavaria = addPlace(tx, { name: "Bayern" });
      return [
        addPlace(tx, { name: "Neustadt", parentId: saxony }),
        addPlace(tx, { name: "Neustadt", parentId: bavaria }),
        addPlace(tx, { name: "Neustadt" }),
      ];
    });
    expect(found).toHaveLength(2);
    expect(found.every(({ certain }) => !certain)).toBe(true);
  });

  test("a cemetery without a town fits too many to be a hint", async () => {
    const { found } = await cases((tx) => [
      ...["Aue", "Berga", "Calau", "Döbeln", "Elster"].map((name) =>
        addPlace(tx, { name: "Friedhof", parentId: addPlace(tx, { name }) })
      ),
      addPlace(tx, { name: "Friedhof" }),
    ]);
    expect(found).toEqual([]);
  });

  test("a name that names another place lies in it", async () => {
    const { duplicates, ids } = await cases((tx) => [
      addPlace(tx, { name: "Hainsberg (Freital)" }),
      addPlace(tx, { name: "Freital" }),
      addPlace(tx, { name: "Reinholdshain bei Dippoldiswalde" }),
      addPlace(tx, { name: "Dippoldiswalde" }),
    ]);
    const [placeId = "", insideId = ""] = ids;
    expect(duplicates.finds).toEqual([]);
    expect(duplicates.inside).toEqual([{ insideId, placeId }]);
  });

  test("the large demo family has one archive without its address", async () => {
    const store = await openTreeStore(createBunSqliteTestAdapter());
    await createLargeDemoTree(store, { persons: 600 });
    const { finds: found, inside } = findDuplicates(await store.snapshot());
    expect(found).toMatchObject([
      { certain: false, kind: "repository", reason: "less" },
    ]);
    expect(inside).toEqual([]);
  });
});

describe("sources, archives and citations entered twice", () => {
  test("the title alone is a question, a call number settles it", async () => {
    const { load } = await treeWith((tx) => {
      addSource(tx, { title: "Kirchenbuch" });
      addSource(tx, { title: "Kirchenbuch" });
      addSource(tx, { author: "Pfarramt", callNumber: "7", title: "Taufen" });
      addSource(tx, { author: "Pfarramt", callNumber: "7", title: "Taufen" });
      addSource(tx, { callNumber: "8", title: "Taufen" });
      addSource(tx, { title: "Trauungen 1801" });
      addSource(tx, { title: "Trauungen 1802" });
    });
    expect(
      finds(await load()).map(({ certain, kind }) => `${kind} ${certain}`)
    ).toEqual(["source true", "source false"]);
  });

  test("archives by address and by abbreviation", async () => {
    const { load } = await treeWith((tx) => {
      addRepository(tx, { name: "Stadtarchiv", url: "https://a.example" });
      addRepository(tx, { name: "Stadtarchiv", url: "https://a.example" });
      addRepository(tx, { name: "Stadtarchiv", url: "https://b.example" });
      addRepository(tx, { name: "Sächs. Staatsarchiv" });
      addRepository(tx, { name: "Sächsisches Staatsarchiv" });
    });
    expect(finds(await load())).toMatchObject([
      { certain: true, reason: "same" },
      { certain: false, reason: "abbreviation" },
    ]);
  });

  test("citations need a page and nothing that differs", async () => {
    const { load } = await treeWith((tx) => {
      const sourceId = addSource(tx, { title: "Taufbuch" });
      addCitation(tx, { sourceId });
      addCitation(tx, { sourceId });
      addCitation(tx, { page: "S. 4", sourceId });
      addCitation(tx, { page: "s. 4", sourceId });
      addCitation(tx, { page: "S. 5", sourceId, transcription: "Anna" });
      addCitation(tx, { page: "S. 5", sourceId });
      addCitation(tx, { page: "S. 6", sourceId, transcription: "Anna" });
      addCitation(tx, { page: "S. 6", sourceId, transcription: "Bernd" });
    });
    expect(finds(await load())).toMatchObject([
      { certain: true, reason: "same" },
      { certain: false, reason: "less" },
    ]);
  });
});

/** Dresden twice, each with a district and events of its own. */
const twoTowns = (tx: Tx) => {
  const land = addPlace(tx, { name: "Deutschland" });
  const full = addPlace(tx, {
    lat: 51.05,
    lng: 13.74,
    name: "Dresden",
    parentId: land,
    type: "city",
  });
  const bare = addPlace(tx, { govId: "DRE", name: "Dresden", uid: "UID-2" });
  const old = addPlace(tx, { name: "Dräsden" });
  addPlaceName(tx, old, { language: "la", name: "Dresda" });
  const districts = [full, bare].map((parentId) =>
    addPlace(tx, { name: "Striesen", parentId })
  );
  const anna = addPerson(tx, { name: { given: "Anna" } });
  const events = [bare, bare, bare, bare, bare, full, old].map((placeId) =>
    addEvent(tx, { placeId, principalId: anna, type: "residence" })
  );
  const sourceId = addSource(tx, { title: "Ortsbuch" });
  addCitation(tx, {
    page: "1",
    sourceId,
    targets: [
      { id: full, kind: "place" },
      { id: bare, kind: "place" },
    ],
  });
  addNote(tx, { id: old, kind: "place" }, "An der Elbe");
  return { bare, districts, events, full, land, old };
};

const linkOf = (snapshot: TreeSnapshot, citationId: string) =>
  snapshot.citationLinksByCitation.get(citationId)?.[0];

describe("mergeRecords", () => {
  test("everything at the places is at the one that stays", async () => {
    const { ids, store } = await treeWith(twoTowns);
    const before = await store.snapshot();
    const all = [ids.full, ids.bare, ids.old];
    const merge = mergeOf(before, "place", all);
    expect(merge.keepId).toBe(ids.bare);
    const inside = mergesInside(before, merge);
    expect(inside).toHaveLength(1);
    await store.write((tx) => {
      mergeRecords(tx, before, [merge, ...inside], WORDS);
    });

    const after = await store.snapshot();
    const kept = after.places.get(ids.bare);
    expect(after.places.size).toBe(3);
    expect(kept).toMatchObject({
      govId: "DRE",
      lat: 51.05,
      name: "Dresden",
      parentId: ids.land,
      type: "city",
      uid: "UID-2",
    });
    // A file that names one of the others still finds this one.
    expect(kept?.extensions?.map(({ value }) => value).toSorted()).toEqual(
      [ids.full, ids.old].toSorted()
    );
    expect(after.eventsByPlace.get(ids.bare)).toHaveLength(ids.events.length);
    expect(
      after.placeNamesByPlace
        .get(ids.bare)
        ?.map(({ name }) => name)
        .toSorted()
    ).toEqual(["Dresda", "Dräsden"]);
    expect(citationsFor(after, "place", ids.bare)).toHaveLength(1);
    expect(
      after.notesByTarget
        .get(targetKey("place", ids.bare))
        ?.map(({ body }) => body)
    ).toEqual(["An der Elbe"]);
    expect(after.placeChildren.get(ids.bare)).toHaveLength(1);

    await store.undo();
    const undone = await store.snapshot();
    expect(undone.places).toEqual(before.places);
    expect(undone.eventsByPlace).toEqual(before.eventsByPlace);
    expect(undone.citationLinksByTarget).toEqual(before.citationLinksByTarget);
  });

  test("a town cannot be merged with the country around it", async () => {
    const { ids, load } = await treeWith(twoTowns);
    expect(canMergeRecords(await load(), "place", [ids.full, ids.land])).toBe(
      false
    );
  });

  test("merging a country and a town in it at once keeps the tree whole", async () => {
    const { ids, store } = await treeWith((tx) => {
      const lands = ["Sachsen", "Sachsen"].map((name) =>
        addPlace(tx, { name })
      );
      const towns = lands.map((parentId) =>
        addPlace(tx, { name: "Aue", parentId })
      );
      return { lands, towns };
    });
    const before = await store.snapshot();
    const lands = mergeOf(before, "place", ids.lands);
    await store.write((tx) => {
      mergeRecords(
        tx,
        before,
        [
          mergeOf(before, "place", ids.towns),
          lands,
          ...mergesInside(before, lands),
        ],
        WORDS
      );
    });
    const after = await store.snapshot();
    expect(after.places.size).toBe(2);
    expect(after.placeChildren.get(lands.keepId)).toHaveLength(1);
  });

  test("a note is left out only where the other says all its words", async () => {
    const { ids, store } = await treeWith((tx) => {
      const sourceId = addSource(tx, { title: "Taufen" });
      return ["Nachtrag, Blatt 12", "Blatt 1", "nachtrag,"].map((note) =>
        addCitation(tx, { note, page: "S. 3", sourceId })
      );
    });
    const [keepId = "", ...otherIds] = ids;
    const before = await store.snapshot();
    await store.write((tx) => {
      mergeRecords(tx, before, [{ keepId, kind: "citation", otherIds }], WORDS);
    });
    const { citations } = await store.snapshot();
    expect([...citations.values()].map(({ note }) => note)).toEqual([
      "Nachtrag, Blatt 12\n\nBlatt 1",
    ]);
  });

  test("the chosen value leads and the other is written down", async () => {
    const { ids, store } = await treeWith((tx) => {
      const archives = [
        addRepository(tx, { name: "Archiv", phone: "1" }),
        addRepository(tx, { name: "Archiv", phone: "2" }),
      ];
      const [first = "", second = ""] = archives;
      const books = [
        addSource(tx, {
          author: "A",
          note: "Rot",
          repositoryId: first,
          title: "Buch",
        }),
        addSource(tx, {
          author: "B",
          note: "Blau",
          repositoryId: second,
          title: "Buch",
        }),
      ];
      const found = books.map((sourceId) =>
        addCitation(tx, { page: "S. 1", sourceId })
      );
      return { archives, books, found };
    });
    const before = await store.snapshot();
    const books = mergeOf(before, "source", ids.books, {
      author: ids.books[1],
    });
    await store.write((tx) => {
      mergeRecords(
        tx,
        before,
        [
          books,
          mergeOf(before, "repository", ids.archives),
          ...mergesInside(before, books),
        ],
        WORDS
      );
    });
    const after = await store.snapshot();
    const [archive] = [...after.repositories.values()];
    const [book] = [...after.sources.values()];
    expect(after.repositories.size).toBe(1);
    expect(archive).toMatchObject({ note: "left: phone", phone: "1" });
    expect(after.sources.size).toBe(1);
    expect(book).toMatchObject({
      author: "B",
      note: "Rot\n\nBlau\n\nleft: author",
      repositoryId: archive?.id,
    });
    expect([...after.citations.values()]).toMatchObject([
      { page: "S. 1", sourceId: book?.id },
    ]);
  });

  test("coordinates and kind of a place are not lost", async () => {
    const { ids, store } = await treeWith((tx) => {
      const land = addPlace(tx, { name: "Sachsen" });
      return [
        addPlace(tx, { lat: 51, lng: 13, name: "Neustadt", parentId: land }),
        addPlace(tx, { lat: 51.05, lng: 13, name: "Neustadt", parentId: land }),
      ];
    });
    const before = await store.snapshot();
    expect(finds(before)).toMatchObject([{ certain: false, kind: "place" }]);
    await store.write((tx) => {
      mergeRecords(tx, before, [mergeOf(before, "place", ids)], WORDS);
    });
    const after = await store.snapshot();
    expect([...after.notesByTarget.values()].flat()).toMatchObject([
      { body: "left: position" },
    ]);
  });

  test("two merges never put a place inside itself", async () => {
    const { ids, store } = await treeWith((tx) => {
      const c = addPlace(tx, { govId: "2", name: "C" });
      const b = addPlace(tx, { govId: "1", name: "B" });
      const a = addPlace(tx, { govId: "1", name: "A", parentId: c });
      const d = addPlace(tx, { govId: "2", name: "D", parentId: b });
      return { ab: [a, b], cd: [c, d] };
    });
    const before = await store.snapshot();
    await store.write((tx) => {
      mergeRecords(
        tx,
        before,
        [mergeOf(before, "place", ids.ab), mergeOf(before, "place", ids.cd)],
        WORDS
      );
    });
    const { places } = await store.snapshot();
    expect(places.size).toBe(3);
    expect([...places.values()].some(({ parentId }) => !parentId)).toBe(true);
  });

  test("the search finds what moved by the name that stayed", async () => {
    const { ids, store } = await treeWith((tx) => {
      const places = ["Breslau", "Wroclaw"].map((name) =>
        addPlace(tx, { name })
      );
      const bert = addPerson(tx, { name: { given: "Bert" } });
      addEvent(tx, { placeId: places[1], principalId: bert, type: "birth" });
      const sources = ["Taufbuch", "Kirchenregister"].map((title) =>
        addSource(tx, { title })
      );
      const cited = addCitation(tx, { page: "7", sourceId: sources[1] ?? "" });
      return { bert, cited, places, sources };
    });
    const before = await store.snapshot();
    const [place = "", otherPlace = ""] = ids.places;
    const [source = "", otherSource = ""] = ids.sources;
    await store.write((tx) => {
      mergeRecords(
        tx,
        before,
        [
          { keepId: place, kind: "place", otherIds: [otherPlace] },
          { keepId: source, kind: "source", otherIds: [otherSource] },
        ],
        WORDS
      );
    });
    const found = async (text: string) => {
      const hits = await store.search(text);
      return hits.map(({ id }) => id);
    };
    expect(await found("Breslau")).toContain(ids.bert);
    expect(await found("Taufbuch")).toContain(ids.cited);
  });

  test("what a file said at a citation's statement is kept", async () => {
    const node = { tag: "_X", value: "1" };
    const { ids, store } = await treeWith((tx) => {
      const id = addPerson(tx, { name: { given: "Anna" } });
      const sourceId = addSource(tx, { title: "Buch" });
      const targets = [{ id, kind: "person" as const }];
      return [1, 2].map(() =>
        addCitation(tx, { page: "1", sourceId, targets })
      );
    });
    const [first = "", second = ""] = ids;
    const link = linkOf(await store.snapshot(), second);
    await store.write((tx) => {
      tx.update(citationLinks, link?.id ?? "", { extensions: [node] });
    });
    const before = await store.snapshot();
    await store.write((tx) => {
      mergeRecords(
        tx,
        before,
        [{ keepId: first, kind: "citation", otherIds: [second] }],
        WORDS
      );
    });
    const after = await store.snapshot();
    expect(after.citationLinksByCitation.get(first)).toHaveLength(1);
    expect(linkOf(after, first)?.extensions).toEqual([node]);
  });

  test("two views of who knew it both stay", async () => {
    const { ids, store } = await treeWith((tx) => {
      const anna = addPerson(tx, { name: { given: "Anna" } });
      const sourceId = addSource(tx, { title: "Buch" });
      const targets = [{ id: anna, kind: "person" as const }];
      return {
        anna,
        found: [
          addCitation(tx, { page: "1", sourceId, targets }),
          addCitation(tx, { page: "1", sourceId, targets }),
          addCitation(tx, { page: "1", sourceId, targets }),
        ],
      };
    });
    const loaded = await store.snapshot();
    await store.write((tx) => {
      for (const [index, informant] of (
        ["primary", "secondary"] as const
      ).entries()) {
        const link = loaded.citationLinksByCitation.get(
          ids.found[index] ?? ""
        )?.[0];
        tx.update(citationLinks, link?.id ?? "", { informant });
      }
    });
    const before = await store.snapshot();
    await store.write((tx) => {
      mergeRecords(tx, before, [mergeOf(before, "citation", ids.found)], WORDS);
    });
    const after = await store.snapshot();
    expect(after.citations.size).toBe(1);
    expect(
      after.citationLinksByTarget
        .get(targetKey("person", ids.anna))
        ?.map(({ informant }) => informant)
        .toSorted()
    ).toEqual(["primary", "secondary"]);
  });
});

describe("records called different", () => {
  test("are no find any more, and stay apart from what took one in", async () => {
    const { ids, store } = await treeWith((tx) =>
      ["Aue", "Aue", "Aue"].map((name) => addPlace(tx, { name }))
    );
    const [a = "", b = "", c = ""] = ids;
    const first = await store.snapshot();
    await store.write((tx) => {
      setKeptApart(tx, first, [a, b], true);
    });
    const second = await store.snapshot();
    expect(finds(second)).toHaveLength(2);
    await store.write((tx) => {
      mergeRecords(
        tx,
        second,
        [{ keepId: c, kind: "place", otherIds: [a] }],
        WORDS
      );
    });
    expect(finds(await store.snapshot())).toEqual([]);
  });

  test("holds for persons too", async () => {
    const { ids, store } = await treeWith((tx) =>
      [1, 2].map(() =>
        addPerson(tx, { name: { given: "Anna", surname: "Beispiel" } })
      )
    );
    const hints = async () =>
      runSanityChecks(await store.snapshot()).filter(
        ({ code }) => code === "duplicate_candidate"
      );
    expect(await hints()).toHaveLength(1);
    const snapshot = await store.snapshot();
    await store.write((tx) => {
      setKeptApart(tx, snapshot, ids, true);
    });
    expect(await hints()).toEqual([]);
  });

  test("holds for the person another one became part of", async () => {
    const { ids, store } = await treeWith((tx) =>
      ["Anna", "Berta", "Clara"].map((given) =>
        addPerson(tx, { name: { given, surname: "Beispiel" } })
      )
    );
    const [anna = "", berta = "", clara = ""] = ids;
    const before = await store.snapshot();
    await store.write((tx) => {
      setKeptApart(tx, before, [berta, clara], true);
    });
    const snapshot = await store.snapshot();
    await store.write((tx) => {
      mergePersons(tx, snapshot, anna, berta, new ChildTies());
    });
    expect(keptApart(await store.snapshot())).toContain(pairKey(anna, clara));
    // Nobody called Anna and Clara different: undoing the merge ends it.
    await store.undo();
    expect([...keptApart(await store.snapshot())]).toEqual([
      pairKey(berta, clara),
    ]);
  });
});

test("among hundreds of one name only the same are compared", async () => {
  const { found, ids } = await cases((tx) => {
    const others = Array.from({ length: 300 }, (_, index) =>
      addSource(tx, { author: `Pfarrer ${index}`, title: "Kirchenbuch" })
    );
    return [
      ...others.slice(0, 1),
      addSource(tx, { author: "Pfarrer 0", title: "Kirchenbuch" }),
    ];
  });
  expect(found.map((find) => find.ids)).toEqual([ids.toSorted()]);
});

test("a place is put inside another", async () => {
  const { ids, store } = await treeWith((tx) => [
    addPlace(tx, { name: "Hainsberg" }),
    addPlace(tx, { name: "Freital" }),
  ]);
  const [part = "", town = ""] = ids;
  await store.write((tx) => {
    placeInside(tx, part, town);
  });
  const { places } = await store.snapshot();
  expect(places.get(part)?.parentId).toBe(town);
});

test("a new name is known as the one another record has", async () => {
  const { ids, load } = await treeWith((tx) => {
    const land = addPlace(tx, { name: "Deutschland" });
    return {
      far: addPlace(tx, { lat: 48, lng: 9, name: "Neustadt" }),
      here: addPlace(tx, { lat: 51, lng: 13.7, name: "Dressden" }),
      land,
      same: addPlace(tx, { name: "Dresden", parentId: land }),
      source: addSource(tx, { callNumber: "1", title: "Taufen" }),
      twin: addSource(tx, { title: "Trauungen" }),
    };
  });
  const snapshot = await load();
  const ofPlace = (name: string, parentId: string | null = null) =>
    namesakeOf(snapshot, { id: ids.here, kind: "place", name, parentId });
  expect(ofPlace("dresden")).toBe(ids.same);
  expect(ofPlace("Dresden", ids.land)).toBe(ids.same);
  expect(ofPlace("Neustadt")).toBeNull();
  expect(ofPlace("Deutschland", ids.land)).toBeNull();
  expect(ofPlace(" ")).toBeNull();
  expect(
    namesakeOf(snapshot, { id: ids.source, kind: "source", name: "Trauungen" })
  ).toBe(ids.twin);
});
