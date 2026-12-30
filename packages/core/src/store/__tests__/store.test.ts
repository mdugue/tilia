import { describe, expect, test } from "bun:test";

import { parseDate } from "../../dates";
import {
  mediaItems,
  persons as personRows,
  places,
  sources,
} from "../../schema";
import {
  birthOf,
  childrenOf,
  displayName,
  parentsOf,
  partnersOf,
} from "../../snapshot";
import { createBunSqliteTestAdapter } from "../../testing";
import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addNote,
  addPerson,
  addPlace,
  addSource,
  deletePerson,
  deleteSource,
  linkMedia,
  removeMediaLink,
  updateName,
} from "../commands";
import { META_KEYS } from "../meta-keys";
import { HISTORY_KEEP, openTreeStore } from "../store";

const setup = async () => {
  let clock = 1_700_000_000_000;
  const adapter = createBunSqliteTestAdapter();
  const store = await openTreeStore(adapter, {
    name: "Test",
    now: () => {
      clock += 1000;
      return clock;
    },
  });
  return { adapter, store };
};

const seedFamily = async (store: Awaited<ReturnType<typeof setup>>["store"]) =>
  await store.write((tx) => {
    const place = addPlace(tx, { name: "Lindenau", type: "village" });
    const father = addPerson(tx, {
      name: { given: "Johann Georg", surname: "Meier" },
      sex: "M",
    });
    const mother = addPerson(tx, {
      name: { given: "Anna Maria", surname: "Schäfer" },
      sex: "F",
    });
    const child = addPerson(tx, {
      name: {
        callName: "Friedrich",
        given: "Karl Friedrich",
        surname: "Meier",
      },
      sex: "M",
    });
    const family = addFamily(tx, {
      partner1Id: father,
      partner2Id: mother,
      type: "marriage",
    });
    addChild(tx, family, child);
    const birth = addEvent(tx, {
      date: parseDate("um 12. März 1743"),
      placeId: place,
      principalId: child,
      type: "birth",
    });
    addEvent(tx, {
      principalId: father,
      type: "occupation",
      value: "Hufschmied",
    });
    const source = addSource(tx, { title: "Kirchenbuch Lindenau 1720–1790" });
    const citation = addCitation(tx, {
      page: "S. 42, Nr. 17",
      quality: 3,
      sourceId: source,
      targets: [{ id: birth, kind: "event" }],
      transcription: "Carolus Fridericus, filius Joh. Georgii Meier",
    });
    return { birth, child, citation, family, father, mother, place, source };
  });

describe("TreeStore", () => {
  test("stores tree metadata on first open only", async () => {
    const { adapter, store } = await setup();
    const first = await store.snapshot();
    expect(first.meta.get("name")).toBe("Test");
    const again = await openTreeStore(adapter, { name: "Other" });
    const second = await again.snapshot();
    expect(second.meta.get("tree_id")).toBe(first.meta.get("tree_id") ?? "");
    expect(second.meta.get("name")).toBe("Test");
  });

  test("a composite write is one atomic batch and shows up in the snapshot", async () => {
    const { adapter, store } = await setup();
    const before = adapter.batchCount();
    const ids = await seedFamily(store);
    expect(adapter.batchCount()).toBe(before + 1);

    const snapshot = await store.snapshot();
    expect(snapshot.persons.size).toBe(3);
    expect(displayName(snapshot, ids.child)).toBe("Karl Friedrich Meier");
    expect(displayName(snapshot, ids.child, "short")).toBe("Friedrich Meier");
    expect(displayName(snapshot, ids.mother, "surname-first")).toBe(
      "Schäfer, Anna Maria"
    );
    expect(parentsOf(snapshot, ids.child).map((link) => link.parentId)).toEqual(
      [ids.father, ids.mother]
    );
    expect(childrenOf(snapshot, ids.mother)).toEqual([
      { childId: ids.child, familyId: ids.family, relation: "biological" },
    ]);
    expect(partnersOf(snapshot, ids.father)).toEqual([
      { familyId: ids.family, partnerId: ids.mother },
    ]);
    const birth = birthOf(snapshot, ids.child);
    expect(birth?.dateValue).toBe("ABT 12 MAR 1743");
    expect(birth?.dateSortMin).toBeGreaterThan(2_000_000);
  });

  test("phonetic keys are written with names", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const snapshot = await store.snapshot();
    const name = snapshot.namesByPerson.get(ids.father)?.[0];
    expect(name?.cologneSurname).toBe("67");
    expect(name?.soundexSurname).toBe("M600");
  });

  test("full-text search finds names, occupations, places and transcriptions", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const byName = await store.search("schafer anna");
    expect(byName[0]).toMatchObject({ id: ids.mother, kind: "person" });
    const byOccupation = await store.search("hufschm");
    expect(byOccupation.map((hit) => hit.id)).toContain(ids.father);
    const byPlace = await store.search("Lindenau", { kinds: ["place"] });
    expect(byPlace.map((hit) => hit.id)).toEqual([ids.place]);
    const byTranscription = await store.search("Fridericus");
    expect(byTranscription[0]?.kind).toBe("citation");
    expect(await store.search("   ")).toEqual([]);
  });

  test.each([
    ["İstanbul", "İstanbul"],
    ["istanbul", "İstanbul"],
    ["München", "München"],
    ["München", "Mu\u0308nchen"],
  ])(
    "search finds a name however its accents are written: %s",
    async (input, name) => {
      const { store } = await setup();
      await store.write((tx) => {
        addPlace(tx, { name });
      });
      const hits = await store.search(input.normalize("NFD"));
      expect(hits.map((hit) => hit.title)).toEqual([name]);
    }
  );

  test("search falls back to phonetic matches", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const hits = await store.search("Mayr");
    expect(hits.map((hit) => hit.id).toSorted()).toEqual(
      [ids.child, ids.father].toSorted()
    );
    expect(hits.every((hit) => hit.match === "phonetic")).toBe(true);
  });

  test("the search index follows edits", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const snapshot = await store.snapshot();
    const name = snapshot.namesByPerson.get(ids.mother)?.[0];
    await store.write((tx) => {
      updateName(tx, name?.id ?? "", { given: "Anna Maria", surname: "Weber" });
    });
    expect(await store.search("Schäfer")).toEqual([]);
    const hits = await store.search("Weber");
    expect(hits.map((hit) => hit.id)).toEqual([ids.mother]);
  });

  test("persons are found by the new name of a place, not by the old one", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const personsAt = async (name: string) => {
      const hits = await store.search(name, { kinds: ["person"] });
      return hits.map((hit) => hit.id);
    };
    expect(await personsAt("Lindenau")).toEqual([ids.child]);
    await store.write((tx) => {
      tx.update(places, ids.place, { name: "Grünhain" });
    });
    expect(await personsAt("Lindenau")).toEqual([]);
    expect(await personsAt("Grünhain")).toEqual([ids.child]);
  });

  test("citations are found by the new title of a source, not by the old one", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const citationsIn = async (title: string) => {
      const hits = await store.search(title, { kinds: ["citation"] });
      return hits.map((hit) => hit.id);
    };
    expect(await citationsIn("Kirchenbuch")).toEqual([ids.citation]);
    await store.write((tx) => {
      tx.update(sources, ids.source, { title: "Taufregister" });
    });
    expect(await citationsIn("Kirchenbuch")).toEqual([]);
    expect(await citationsIn("Taufregister")).toEqual([ids.citation]);
  });

  test("deleting a person cascades but keeps the union", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    await store.write((tx) => {
      addNote(tx, { id: ids.child, kind: "person" }, "Pate unklar");
    });
    await store.write((tx) => {
      deletePerson(tx, ids.child);
    });
    const snapshot = await store.snapshot();
    expect(snapshot.persons.has(ids.child)).toBe(false);
    expect(snapshot.events.has(ids.birth)).toBe(false);
    expect(snapshot.families.has(ids.family)).toBe(true);
    expect(snapshot.childrenByFamily.get(ids.family)).toBeUndefined();
    expect(snapshot.notes.size).toBe(0);
    expect(await store.search("Friedrich")).toEqual([]);
  });

  test("deleting a source leaves nothing on its citations behind", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const sourceId = await store.write((tx) => {
      const source = addSource(tx, { title: "Kirchenbuch", type: "other" });
      const citation = addCitation(tx, {
        sourceId: source,
        targets: [{ id: ids.birth, kind: "event" }],
      });
      const scan = tx.insert(mediaItems, {
        byteSize: 1,
        fileExtension: "jpg",
        mimeType: "image/jpeg",
        originalName: "scan",
        sha256: "scan".padEnd(64, "0"),
        title: "Scan",
      });
      linkMedia(tx, scan, { id: citation, kind: "citation" });
      addNote(tx, { id: citation, kind: "citation" }, "Schwer lesbar");
      return source;
    });
    await store.write((tx) => {
      deleteSource(tx, sourceId);
    });
    const snapshot = await store.snapshot();
    expect(snapshot.media.size).toBe(1);
    expect(snapshot.mediaLinksByMedia.size).toBe(0);
    expect(snapshot.notes.size).toBe(0);
  });

  test("a file taken off a person is no longer their portrait", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const { links, portrait } = await store.write((tx) => {
      const [photo, scan] = ["photo", "scan"].map((name) =>
        tx.insert(mediaItems, {
          byteSize: 1,
          fileExtension: "jpg",
          mimeType: "image/jpeg",
          originalName: name,
          sha256: name.padEnd(64, "0"),
          title: name,
        })
      );
      const made = [
        // The child's portrait, which the father shows as well.
        linkMedia(tx, photo ?? "", { id: ids.child, kind: "person" }),
        linkMedia(tx, photo ?? "", { id: ids.father, kind: "person" }),
        linkMedia(tx, scan ?? "", { id: ids.child, kind: "person" }),
      ];
      tx.update(personRows, ids.child, { primaryMediaId: photo });
      return { links: made, portrait: photo };
    });
    const linkOf = async (id: string | undefined) => {
      const snapshot = await store.snapshot();
      const link = [...snapshot.mediaLinksByMedia.values()]
        .flat()
        .find((candidate) => candidate.id === id);
      if (!link) {
        throw new Error("The link is gone");
      }
      return link;
    };
    const [ofChild, ofFather, scanOfChild] = links;

    // A file read in can show one picture twice, with two regions.
    const twice = await store.write((tx) =>
      linkMedia(tx, portrait ?? "", { id: ids.child, kind: "person" })
    );
    for (const other of [ofFather, scanOfChild, twice]) {
      const link = await linkOf(other);
      const before = await store.snapshot();
      await store.write((tx) => {
        removeMediaLink(tx, before, link);
      });
    }
    let snapshot = await store.snapshot();
    expect(snapshot.persons.get(ids.child)?.primaryMediaId).toBe(portrait);

    const link = await linkOf(ofChild);
    const last = snapshot;
    await store.write((tx) => {
      removeMediaLink(tx, last, link);
    });
    snapshot = await store.snapshot();
    expect(snapshot.persons.get(ids.child)?.primaryMediaId).toBeNull();
    expect(snapshot.mediaLinksByMedia.size).toBe(0);

    await store.undo();
    snapshot = await store.snapshot();
    expect(snapshot.persons.get(ids.child)?.primaryMediaId).toBe(portrait);
  });

  test("undo reverts whole user actions, newest first", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    await store.write((tx) => {
      deletePerson(tx, ids.child);
    });
    expect(await store.undoDepth()).toBe(2);

    expect(await store.undo()).toBe(true);
    const restored = await store.snapshot();
    expect(restored.persons.has(ids.child)).toBe(true);
    expect(birthOf(restored, ids.child)?.id).toBe(ids.birth);
    expect(parentsOf(restored, ids.child)).toHaveLength(2);
    const hits = await store.search("Friedrich");
    expect(hits.map((hit) => hit.id)).toContain(ids.child);

    expect(await store.undo()).toBe(true);
    const empty = await store.snapshot();
    expect(empty.persons.size).toBe(0);
    expect(empty.sources.size).toBe(0);
    expect(await store.undo()).toBe(false);
  });

  test("undoing or redoing twice at once goes over two actions", async () => {
    const { store } = await setup();
    const id = await store.write((tx) => addPlace(tx, { name: "Alt" }));
    await store.write((tx) => {
      tx.update(places, id, { name: "Neu" });
    });
    const nameNow = async () => {
      const snapshot = await store.snapshot();
      return snapshot.places.get(id)?.name;
    };
    await Promise.all([store.undo(), store.undo()]);
    expect(await nameNow()).toBeUndefined();
    await Promise.all([store.redo(), store.redo()]);
    expect(await nameNow()).toBe("Neu");
  });

  test("several actions are undone at once and redone one by one", async () => {
    const { adapter, store } = await setup();
    const ids = await seedFamily(store);
    const { persons } = await import("../../schema");
    for (const sex of ["F", "X"] as const) {
      await store.write((tx) => {
        tx.update(persons, ids.child, { sex });
      });
    }
    const [last = "", middle = "", first = ""] = await store.stepsAfter(null);
    expect(await store.stepsAfter(first)).toEqual([last, middle]);
    const batches = adapter.batchCount();
    expect(await store.undo(2)).toBe(true);
    expect(adapter.batchCount()).toBe(batches + 1);
    expect(await store.stepsAfter(first)).toEqual([]);
    expect(await store.isInEffect(first)).toBe(true);
    expect(await store.isInEffect(last)).toBe(false);
    expect(await store.undoDepth()).toBe(1);
    const sexNow = async () => {
      const { persons: stored } = await store.snapshot();
      return stored.get(ids.child)?.sex;
    };
    expect(await sexNow()).toBe("M");
    await store.redo();
    expect(await sexNow()).toBe("F");
    await store.redo();
    expect(await sexNow()).toBe("X");
    expect(await store.isInEffect(last)).toBe(true);
  });

  test("undo restores edited values including JSON columns", async () => {
    const { store } = await setup();
    const personId = await store.write((tx) => addPerson(tx, { sex: "F" }));
    const { persons } = await import("../../schema");
    await store.write((tx) => {
      tx.update(persons, personId, {
        extensions: [{ tag: "_UID", value: "X1" }],
        sex: "M",
      });
    });
    await store.write((tx) => {
      tx.update(persons, personId, { extensions: null, sex: "X" });
    });
    await store.undo();
    const snapshot = await store.snapshot();
    expect(snapshot.persons.get(personId)?.sex).toBe("M");
    expect(snapshot.persons.get(personId)?.extensions).toEqual([
      { tag: "_UID", value: "X1" },
    ]);
  });

  test("bulk inserts chunk large row sets", async () => {
    const { store } = await setup();
    const { persons } = await import("../../schema");
    const { uuidv7 } = await import("../../ids");
    const rows = Array.from({ length: 5000 }, () => ({ id: uuidv7() }));
    await store.write(
      (tx) => {
        tx.insertMany(persons, rows);
      },
      { log: false, reindex: false }
    );
    const snapshot = await store.snapshot();
    expect(snapshot.persons.size).toBe(5000);
    expect(await store.undoDepth()).toBe(0);
  });
});

describe("addEvent", () => {
  test("a marriage event turns an unknown union into a marriage", async () => {
    const { store } = await setup();
    const { addPartner } = await import("../commands");
    const ids = await store.write((tx) => {
      const partner = addPerson(tx, { name: { given: "Max" } });
      const unknown = addFamily(tx, { partner1Id: partner });
      const civil = addFamily(tx, { type: "civil_union" });
      addPartner(tx, civil, partner, 1);
      return { civil, unknown };
    });
    await store.write((tx) => {
      addEvent(tx, { familyId: ids.unknown, type: "marriage" });
      addEvent(tx, { familyId: ids.civil, type: "marriage" });
    });
    const snapshot = await store.snapshot();
    expect(snapshot.families.get(ids.unknown)?.type).toBe("marriage");
    expect(snapshot.families.get(ids.civil)?.type).toBe("civil_union");
  });
});

describe("change history", () => {
  test("redo re-applies an undone action exactly", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const original = await store.snapshot();
    await store.write((tx) => {
      deletePerson(tx, ids.child);
    });
    const afterDelete = await store.snapshot();

    expect(await store.undo()).toBe(true);
    expect(await store.redoDepth()).toBe(1);
    const undone = await store.snapshot();
    expect(undone.persons.has(ids.child)).toBe(true);

    expect(await store.redo()).toBe(true);
    const redone = await store.snapshot();
    expect(redone.persons.has(ids.child)).toBe(false);
    expect(redone.events.size).toBe(afterDelete.events.size);
    expect(redone.names.size).toBe(afterDelete.names.size);
    expect(await store.redoDepth()).toBe(0);
    expect(await store.redo()).toBe(false);
    expect(await store.search("Friedrich")).toEqual([]);

    await store.undo();
    await store.undo();
    await store.redo();
    const reseeded = await store.snapshot();
    expect(reseeded.persons.size).toBe(original.persons.size);
    expect(reseeded.citations.size).toBe(original.citations.size);
    expect(birthOf(reseeded, ids.child)?.dateValue).toBe("ABT 12 MAR 1743");
  });

  test("redo restores edits, including several to one row", async () => {
    const { store } = await setup();
    const { persons } = await import("../../schema");
    const personId = await store.write((tx) => addPerson(tx, { sex: "F" }));
    await store.write((tx) => {
      tx.update(persons, personId, { sex: "M" });
      tx.update(persons, personId, { isPrivate: true, sex: "X" });
    });
    await store.undo();
    const reverted = await store.snapshot();
    expect(reverted.persons.get(personId)?.sex).toBe("F");
    await store.redo();
    const restored = await store.snapshot();
    const person = restored.persons.get(personId);
    expect(person?.sex).toBe("X");
    expect(person?.isPrivate).toBe(true);
  });

  test("depths since a moment count only what was done from then on", async () => {
    const { store } = await setup();
    await store.write((tx) => addPerson(tx, { sex: "F" }));
    await store.write((tx) => addPerson(tx, { sex: "M" }));
    const [latest] = await store.history(1);
    const opened = (latest?.at ?? 0) + 1;
    expect(await store.undoDepth(opened)).toBe(0);
    expect(await store.redoDepth(opened)).toBe(0);

    await store.write((tx) => addPerson(tx, { sex: "X" }));
    expect(await store.undoDepth(opened)).toBe(1);
    expect(await store.undoDepth()).toBe(3);

    await store.undo();
    await store.undo();
    expect(await store.undoDepth(opened)).toBe(0);
    expect(await store.redoDepth(opened)).toBe(2);
    // Redone after the moment: the person did it again since.
    await store.redo();
    expect(await store.undoDepth(opened)).toBe(1);
    expect(await store.redoDepth(opened)).toBe(1);
  });

  test("a new action discards what could have been redone", async () => {
    const { store } = await setup();
    const first = await store.write((tx) => addPerson(tx, { sex: "F" }));
    await store.write((tx) => addPerson(tx, { sex: "M" }));
    await store.undo();
    expect(await store.redoDepth()).toBe(1);
    await store.write((tx) => addPerson(tx, { sex: "X" }));
    expect(await store.redoDepth()).toBe(0);
    expect(await store.redo()).toBe(false);
    const snapshot = await store.snapshot();
    expect(snapshot.persons.size).toBe(2);
    expect(snapshot.persons.has(first)).toBe(true);
  });

  test("the history lists actions newest first with what they changed", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    await store.write((tx) => {
      deletePerson(tx, ids.child);
    });
    await store.undo();
    const [latest, seed] = await store.history();
    expect(latest?.undone).toBe(true);
    expect(latest?.nameHint).toBe("Karl Friedrich Meier");
    expect(
      latest?.changes.find((change) => change.tableName === "persons")
    ).toMatchObject({ count: 1, entityId: ids.child, operation: "delete" });
    expect(seed?.undone).toBe(false);
    expect(
      seed?.changes.find((change) => change.tableName === "persons")
    ).toMatchObject({ count: 3, operation: "insert" });
  });

  test("changes since a point in time count actions in effect", async () => {
    const { store } = await setup();
    const ids = await seedFamily(store);
    const [seed] = await store.history();
    const seededAt = seed?.at ?? 0;
    // From just before the seed: setting the project up is not asked for.
    expect(await store.changesSince(seededAt - 1)).toEqual({
      count: 1,
      oldest: seededAt,
    });
    expect(await store.changesSince(seededAt)).toEqual({
      count: 0,
      oldest: null,
    });

    await store.write((tx) => {
      addPlace(tx, { name: "Grimma", type: "city" });
    });
    await store.write((tx) => {
      deletePerson(tx, ids.child);
    });
    const afterTwo = await store.changesSince(seededAt);
    expect(afterTwo.count).toBe(2);
    await store.undo();
    const afterUndo = await store.changesSince(seededAt);
    expect(afterUndo.count).toBe(1);
  });

  test("an older action undone since a point in time counts as a change", async () => {
    const { store } = await setup();
    await seedFamily(store);
    await store.write((tx) => {
      addPlace(tx, { name: "Grimma", type: "city" });
    });
    const [latest] = await store.history();
    const savedAt = latest?.at ?? 0;
    const beforeUndo = await store.changesSince(savedAt);
    expect(beforeUndo.count).toBe(0);

    await store.undo();
    const afterUndo = await store.changesSince(savedAt);
    expect(afterUndo.count).toBe(1);
    expect(afterUndo.oldest).toBeGreaterThan(savedAt);
  });

  test("an action redone since a point in time counts as a change", async () => {
    const { store } = await setup();
    await seedFamily(store);
    await store.write((tx) => {
      addPlace(tx, { name: "Grimma", type: "city" });
    });
    await store.undo();
    const [latest] = await store.history();
    const sinceMade = await store.changesSince(latest?.at ?? 0);
    const undoneAt = sinceMade.oldest ?? 0;
    const beforeRedo = await store.changesSince(undoneAt);
    expect(beforeRedo.count).toBe(0);

    await store.redo();
    const afterRedo = await store.changesSince(undoneAt);
    expect(afterRedo.count).toBe(1);
    expect(afterRedo.oldest).toBeGreaterThan(undoneAt);
  });

  test("every undone step that a new action dropped counts as a change", async () => {
    const { store } = await setup();
    await seedFamily(store);
    const towns = ["Grimma", "Wurzen", "Borna"];
    for (const name of towns) {
      // oxlint-disable-next-line no-await-in-loop -- one action after the other
      await store.write((tx) => {
        addPlace(tx, { name, type: "city" });
      });
    }
    const [latest] = await store.history();
    const savedAt = latest?.at ?? 0;
    for (const _ of towns) {
      // oxlint-disable-next-line no-await-in-loop -- one step after the other
      await store.undo();
    }
    await store.write((tx) => {
      addPlace(tx, { name: "Colditz", type: "city" });
    });
    expect(await store.redoDepth()).toBe(0);

    // Three towns were there at `savedAt` and are gone, and one is new.
    const since = await store.changesSince(savedAt);
    expect(since.count).toBe(towns.length + 1);
    expect(since.oldest).toBeGreaterThan(savedAt);
  });

  test("a later drop does not hide an older dropped step", async () => {
    const { store } = await setup();
    await seedFamily(store);
    await store.write((tx) => {
      addPlace(tx, { name: "Grimma", type: "city" });
    });
    const [latest] = await store.history();
    const savedAt = latest?.at ?? 0;
    await store.undo();
    for (const name of ["Wurzen", "Borna"]) {
      // oxlint-disable-next-line no-await-in-loop -- one action after the other
      await store.write((tx) => {
        addPlace(tx, { name, type: "city" });
      });
      // oxlint-disable-next-line no-await-in-loop -- one step after the other
      await store.undo();
    }

    // Wurzen and Borna came and went after `savedAt`; Grimma is still gone.
    const since = await store.changesSince(savedAt);
    expect(since.count).toBe(1);
  });

  test("a step back in the state it was in at a point in time is no change", async () => {
    const { store } = await setup();
    await seedFamily(store);
    await store.write((tx) => {
      addPlace(tx, { name: "Grimma", type: "city" });
    });
    const [latest] = await store.history();
    const savedAt = latest?.at ?? 0;
    await store.undo();
    await store.redo();
    // Grimma was there at `savedAt` and is there again.
    expect(await store.changesSince(savedAt)).toEqual({
      count: 0,
      oldest: null,
    });

    await store.undo();
    const undone = await store.changesSince(savedAt);
    const undoneAt = undone.oldest ?? 0;
    expect(undone.count).toBe(1);
    expect(undoneAt).toBeGreaterThan(savedAt);

    // Saved while it was undone, then redone and undone: nothing differs.
    await store.redo();
    expect(await store.changesSince(undoneAt)).toMatchObject({ count: 1 });
    await store.undo();
    expect(await store.changesSince(undoneAt)).toMatchObject({ count: 0 });
    expect(await store.changesSince(savedAt)).toMatchObject({ count: 1 });
  });

  test("a step undone before a point in time and dropped after it is no change", async () => {
    const { store } = await setup();
    await seedFamily(store);
    await store.write((tx) => {
      addPlace(tx, { name: "Grimma", type: "city" });
    });
    await store.undo();
    const [latest] = await store.history();
    const undone = await store.changesSince(latest?.at ?? 0);
    const savedAt = undone.oldest ?? 0;
    await store.write((tx) => {
      addPlace(tx, { name: "Wurzen", type: "city" });
    });

    // Grimma was already gone at `savedAt`: only Wurzen is new.
    const since = await store.changesSince(savedAt);
    expect(since.count).toBe(1);
  });

  test("each write outside the change history counts, from the first one", async () => {
    const adapter = createBunSqliteTestAdapter();
    let time = 1000;
    const store = await openTreeStore(adapter, { now: () => time });
    const savedAt = time;
    for (const name of ["Familie Vogel", "Familie Vogel-Wolf"]) {
      time += 1000;
      // oxlint-disable-next-line no-await-in-loop -- one write after the other
      await store.write(
        (tx) => {
          tx.setMeta(META_KEYS.name, name);
        },
        { log: false }
      );
    }

    expect(await store.changesSince(savedAt)).toEqual({
      count: 2,
      oldest: savedAt + 1000,
    });
    expect(await store.undoDepth()).toBe(0);
  });

  test("steps the history no longer holds still count", async () => {
    const { adapter, store } = await setup();
    const before = await store.changesSince(0);
    const steps = HISTORY_KEEP + 5;
    for (const step of Array.from({ length: steps }).keys()) {
      // oxlint-disable-next-line no-await-in-loop -- one action after the other
      await store.write((tx) => {
        addPlace(tx, { name: `Ort ${step}`, type: "city" });
      });
    }

    const reopened = await openTreeStore(adapter);
    expect(await reopened.undoDepth()).toBe(HISTORY_KEEP);
    const since = await reopened.changesSince(0);
    expect(since.count).toBe(before.count + steps);
  });

  test("opening a project again writes nothing", async () => {
    const { adapter, store } = await setup();
    await store.write((tx) => {
      addPlace(tx, { name: "Görlitz", type: "city" });
    });
    const before = adapter.batchCount();

    await openTreeStore(adapter);
    expect(adapter.batchCount()).toBe(before);
  });
});
