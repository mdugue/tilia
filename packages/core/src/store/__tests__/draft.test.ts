import { describe, expect, test } from "bun:test";

import { parseDate } from "../../dates";
import {
  familyChildren,
  mediaItems,
  mediaLinks,
  researchNotes,
} from "../../schema";
import { buildSnapshot } from "../../snapshot";
import type { TreeRows } from "../../snapshot";
import { createBunSqliteTestAdapter } from "../../testing";
import {
  addChild,
  addCitation,
  addEvent,
  addFamily,
  addNote,
  addPerson,
  addPlace,
  addRepository,
  addSource,
  deleteCitation,
  deleteEvent,
  deletePerson,
  deletePlace,
  deleteRepository,
  linkCitation,
  linkMedia,
  updateCitation,
  updateEvent,
  updatePerson,
} from "../commands";
import {
  applyActions,
  diffRows,
  recordAction,
  replayActions,
  withoutAdded,
} from "../draft";
import type { DraftAction } from "../draft";
import { DraftUnsupportedError } from "../draft-unsupported";
import { openTreeStore } from "../store";
import type { Tx } from "../tx";

const NOW = 1_700_000_000_000;

const setup = async () => {
  const adapter = createBunSqliteTestAdapter();
  const store = await openTreeStore(adapter, { name: "Test", now: () => NOW });
  const ids = await store.write((tx) => {
    const village = addPlace(tx, { name: "Lindenau", type: "village" });
    const hamlet = addPlace(tx, {
      name: "Oberdorf",
      parentId: village,
      type: "other",
    });
    const father = addPerson(tx, {
      name: { given: "Johann", surname: "Meier" },
      sex: "M",
    });
    const mother = addPerson(tx, {
      name: { given: "Anna", surname: "Schäfer" },
      sex: "F",
    });
    const family = addFamily(tx, { partner1Id: father, partner2Id: mother });
    const birth = addEvent(tx, {
      date: parseDate("12 MAR 1801"),
      placeId: hamlet,
      principalId: father,
      type: "birth",
    });
    const archive = addRepository(tx, { name: "Pfarrarchiv" });
    const source = addSource(tx, {
      repositoryId: archive,
      title: "Kirchenbuch Lindenau",
    });
    const citation = addCitation(tx, {
      page: "S. 12",
      sourceId: source,
      targets: [{ id: birth, kind: "event" }],
    });
    addNote(tx, { id: father, kind: "person" }, "Erste Notiz");
    return {
      archive,
      birth,
      citation,
      family,
      father,
      hamlet,
      mother,
      source,
      village,
    };
  });
  return { ids, store };
};

/** Rows in a fixed order, so two ways to the same tree compare equal. */
const sorted = (rows: TreeRows) =>
  Object.fromEntries(
    Object.entries(rows).map(([key, list]: [string, readonly object[]]) => [
      key,
      list.toSorted((a, b) => (JSON.stringify(a) < JSON.stringify(b) ? -1 : 1)),
    ])
  );

/** Records each build as an action of its own, as a draft's page does. */
const record = (...builds: ((tx: Tx) => void)[]): DraftAction[] =>
  builds.map((build) => recordAction(build, NOW).action);

describe("draft", () => {
  test("shows on top of the stored rows what saving will write", async () => {
    const { ids, store } = await setup();
    const actions = record(
      (tx) => {
        const child = addPerson(tx, {
          name: { given: "Karl", surname: "Meier" },
          sex: "M",
        });
        addChild(tx, ids.family, child);
        addEvent(tx, {
          date: parseDate("1830"),
          familyId: ids.family,
          type: "marriage",
        });
      },
      (tx) => {
        updatePerson(tx, ids.mother, { isPrivate: true, sex: "U" });
        updateEvent(tx, ids.birth, {
          date: parseDate("13 MAR 1801"),
          placeId: ids.village,
        });
        updateCitation(tx, ids.citation, { page: "S. 13", quality: 3 });
        linkCitation(tx, ids.citation, { id: ids.father, kind: "person" });
      },
      (tx) => {
        const note = addNote(tx, { id: ids.source, kind: "source" }, "Neu");
        tx.update(researchNotes, note, { body: "Neu und geändert" });
        deleteRepository(tx, ids.archive);
        tx.setMeta("name", "Umbenannt");
      }
    );
    const before = await store.rows();
    const shown = applyActions(before, actions);

    await store.write((tx) => {
      replayActions(tx, actions);
    });

    expect(sorted(shown)).toEqual(sorted(await store.rows()));
  });

  test("removes what a command removes, with everything that hangs on it", async () => {
    const { ids, store } = await setup();
    const actions = record(
      (tx) => {
        deleteEvent(tx, ids.birth);
      },
      (tx) => {
        deleteCitation(tx, ids.citation);
        deletePlace(tx, ids.village, null);
      }
    );
    const shown = applyActions(await store.rows(), actions);
    const snapshot = buildSnapshot(shown);
    expect(snapshot.events.has(ids.birth)).toBe(false);
    expect(snapshot.participantsByEvent.has(ids.birth)).toBe(false);
    expect(snapshot.citations.size).toBe(0);
    expect(snapshot.places.get(ids.hamlet)?.parentId).toBeNull();

    await store.write((tx) => {
      replayActions(tx, actions);
    });

    expect(sorted(shown)).toEqual(sorted(await store.rows()));
  });

  test("saved in one step, a draft is undone in one step", async () => {
    const { ids, store } = await setup();
    const before = sorted(await store.rows());
    const actions = record(
      (tx) => {
        deleteRepository(tx, ids.archive);
      },
      (tx) => {
        addEvent(tx, { familyId: ids.family, type: "marriage" });
      }
    );
    await store.write((tx) => {
      replayActions(tx, actions);
    });
    const saved = await store.snapshot();
    expect(saved.families.get(ids.family)?.type).toBe("marriage");

    expect(await store.undo()).toBe(true);

    const after = await store.rows();
    expect(after.repositories).toHaveLength(1);
    expect(after.sources[0]?.repositoryId).toBe(ids.archive);
    expect(after.families[0]?.type).toBe("unknown");
    expect(Object.keys(sorted(after))).toEqual(Object.keys(before));
  });

  test("an action taken back leaves the others as they were", async () => {
    const { ids, store } = await setup();
    const [first, second] = record(
      (tx) => {
        deleteEvent(tx, ids.birth);
      },
      (tx) => {
        linkMedia(tx, "missing", { id: ids.father, kind: "person" });
      }
    );
    const rows = await store.rows();
    const shown = applyActions(rows, second ? [second] : []);
    expect(first).toBeDefined();
    expect(shown.events).toBe(rows.events);
    expect(shown.mediaLinks).toHaveLength(1);
    expect(shown.mediaLinks[0]?.sortOrder).toBe(0);
  });

  test("a link that was removed and added again has nothing to bring back", async () => {
    const { ids, store } = await setup();
    let child = "";
    await store.write((tx) => {
      child = addPerson(tx, { name: { given: "Karl", surname: "Meier" } });
      addChild(tx, ids.family, child);
    });
    const rows = await store.rows();
    const link = rows.familyChildren[0]?.id ?? "";
    const removed = record((tx) => {
      tx.remove(familyChildren, link);
    });
    const shownRemoved = applyActions(rows, removed);
    expect(
      diffRows(rows, shownRemoved, removed).removed.get(link)?.actionId
    ).toBe(removed[0]?.id ?? "");

    const again = [
      ...removed,
      ...record((tx) => {
        addChild(tx, ids.family, child);
      }),
    ];
    const shown = applyActions(rows, again);
    const diff = diffRows(rows, shown, again);
    // Taking the removal back now would link the child twice.
    expect(diff.removed.get(link)?.actionId).toBeNull();
    expect(shown.familyChildren).toHaveLength(1);
    expect(diff.size).toBe(2);
  });

  test("a row that is let go of leaves the draft with its links", async () => {
    const { ids, store } = await setup();
    const file = {
      fileExtension: "png",
      mimeType: "image/png",
      originalName: "taufe.png",
      sha256: "abc",
      byteSize: 3,
    };
    let picture = "";
    let link = "";
    const actions = record(
      (tx) => {
        picture = tx.insert(mediaItems, file);
        link = linkMedia(tx, picture, { id: ids.father, kind: "person" });
        updatePerson(tx, ids.mother, { sex: "U" });
      },
      (tx) => {
        tx.remove(mediaLinks, link);
      },
      (tx) => {
        tx.update(mediaItems, picture, { title: "Taufe" });
      }
    );
    const rows = await store.rows();
    const kept = withoutAdded(actions, picture);

    // What else the first action did stays; actions left empty are gone.
    expect(kept).toHaveLength(1);
    const shown = applyActions(rows, kept);
    expect(shown.media).toBe(rows.media);
    expect(shown.mediaLinks).toBe(rows.mediaLinks);
    expect(diffRows(rows, shown, kept).changed).toEqual(new Set([ids.mother]));
    expect(withoutAdded(actions, "another")).toEqual(actions);
  });

  test("counts the steps of a draft, and knows how to take a removal back", async () => {
    const { ids, store } = await setup();
    const rows = await store.rows();
    const actions = record(
      (tx) => {
        updatePerson(tx, ids.mother, { sex: "U" });
        addNote(tx, { id: ids.source, kind: "source" }, "Neu");
      },
      (tx) => {
        deleteEvent(tx, ids.birth);
      },
      (tx) => {
        updatePerson(tx, ids.mother, { sex: "F" });
      }
    );
    const diff = diffRows(rows, applyActions(rows, actions), actions);
    // The mother is as she was; the event went with its participant and link.
    expect(diff.changed.size).toBe(0);
    expect(diff.added.size).toBe(1);
    expect(diff.removed.get(ids.birth)?.actionId).toBe(actions[1]?.id);
    expect(diff.removed.size).toBe(3);
    // Two steps: the note, and the event with all that hung on it.
    expect(diff.size).toBe(2);

    const without = actions.filter((action) => action.id !== actions[1]?.id);
    const restored = diffRows(rows, applyActions(rows, without), without);
    expect(restored.removed.size).toBe(0);
  });

  test("refuses what only the database can do", () => {
    expect(() =>
      recordAction((tx) => {
        deletePerson(tx, "someone");
      }, NOW)
    ).toThrow(DraftUnsupportedError);
  });
});
