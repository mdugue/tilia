import { afterEach, describe, expect, test } from "bun:test";

import { addPerson, mediaItems, openTreeStore } from "@urahn/core";
import type { MediaStoreAdapter, OpenProject, TreeStore } from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

import { takeInFiles } from "../../views/media/take-in";
import {
  beginDraft,
  endDraft,
  filesArrived,
  filesSettled,
  mutate,
  refresh,
  saveDraft,
  useApp,
} from "../app";

const encoder = new TextEncoder();

const letter = (text: string) => ({
  bytes: encoder.encode(text),
  name: `${text}.txt`,
});

/** A project in the app's state, as an edit page finds it. */
const openProject = async (): Promise<{
  files: MediaStoreAdapter;
  store: TreeStore;
}> => {
  const db = createBunSqliteTestAdapter();
  const store = await openTreeStore(db, { name: "Test" });
  const files = createMemoryMediaStore();
  const project: OpenProject = {
    db,
    media: files,
    ref: { id: "test", location: "opfs", name: "Test" },
  };
  useApp.setState({ draft: null, project, store });
  await refresh();
  return { files, store };
};

const storedNames = async (store: TreeStore): Promise<string[]> => {
  const snapshot = await store.snapshot();
  return [...snapshot.namesByPerson.values()]
    .flat()
    .map((name) => name.given ?? "")
    .toSorted();
};

const storedMedia = async (store: TreeStore): Promise<number> => {
  const rows = await store.db.select({ id: mediaItems.id }).from(mediaItems);
  return rows.length;
};

/** A file store whose next `put` waits until it is let through. */
const holdingBack = (
  files: MediaStoreAdapter
): {
  files: MediaStoreAdapter;
  reached: Promise<null>;
  letThrough: () => void;
} => {
  const reached = Promise.withResolvers<null>();
  const gate = Promise.withResolvers<null>();
  return {
    files: {
      ...files,
      put: async (ref, bytes) => {
        reached.resolve(null);
        await gate.promise;
        await files.put(ref, bytes);
      },
    },
    letThrough: () => {
      gate.resolve(null);
    },
    reached: reached.promise,
  };
};

afterEach(() => {
  endDraft();
});

describe("saveDraft", () => {
  test("stores the draft and leaves an empty one", async () => {
    const { store } = await openProject();
    beginDraft();
    await mutate((tx) => addPerson(tx, { name: { given: "Anna" } }));
    expect(await storedNames(store)).toEqual([]);

    await saveDraft();
    expect(await storedNames(store)).toEqual(["Anna"]);
    expect(useApp.getState().draft).toEqual([]);
  });

  test("what joins the draft while it is written is stored as well", async () => {
    const { store } = await openProject();
    beginDraft();
    await mutate((tx) => addPerson(tx, { name: { given: "Anna" } }));

    // Save has read the draft and is writing when the next action comes.
    const saving = saveDraft();
    await mutate((tx) => addPerson(tx, { name: { given: "Karl" } }));
    expect(useApp.getState().draft).toHaveLength(2);
    await saving;
    expect(await storedNames(store)).toEqual(["Anna", "Karl"]);
    expect(useApp.getState().draft).toEqual([]);
    expect(useApp.getState().snapshot?.persons.size).toBe(2);
  });
});

describe("a file that is taken in", () => {
  test("joins the draft that is open and is stored by Save", async () => {
    const { files, store } = await openProject();
    beginDraft();
    const ids = await takeInFiles({ files, store }, [letter("Brief")], {
      playbackCopies: false,
    });
    expect(ids).toHaveLength(1);
    expect(await storedMedia(store)).toBe(0);
    expect(useApp.getState().snapshot?.media.size).toBe(1);

    await saveDraft();
    expect(await storedMedia(store)).toBe(1);
  });

  test("is let go when its page was cancelled meanwhile", async () => {
    const { files, store } = await openProject();
    const slow = holdingBack(files);
    beginDraft();
    const taking = takeInFiles(
      { files: slow.files, store },
      [letter("Brief")],
      { playbackCopies: false }
    );
    await slow.reached;
    endDraft();
    slow.letThrough();

    expect(await taking).toEqual([]);
    await filesSettled();
    expect(await storedMedia(store)).toBe(0);
    expect(useApp.getState().snapshot?.media.size).toBe(0);
    expect(await files.list()).toEqual([]);
  });

  test("does not join the draft of the page that was opened next", async () => {
    const { files, store } = await openProject();
    const slow = holdingBack(files);
    beginDraft();
    const taking = takeInFiles(
      { files: slow.files, store },
      [letter("Brief")],
      { playbackCopies: false }
    );
    await slow.reached;
    endDraft();
    beginDraft();
    slow.letThrough();

    expect(await taking).toEqual([]);
    expect(useApp.getState().draft).toEqual([]);
  });

  test("is what Save waits for", async () => {
    const { files, store } = await openProject();
    const slow = holdingBack(files);
    beginDraft();
    const taking = takeInFiles(
      { files: slow.files, store },
      [letter("Brief")],
      { playbackCopies: false }
    );
    await slow.reached;
    let arrived = false;
    const waiting = (async () => {
      await filesArrived();
      arrived = true;
    })();
    await Promise.resolve();
    expect(arrived).toBe(false);

    slow.letThrough();
    await waiting;
    expect(await taking).toHaveLength(1);
    expect(useApp.getState().draft).toHaveLength(1);
  });
});

describe("without a draft", () => {
  test("saveDraft stores nothing", async () => {
    const { store } = await openProject();
    let failed = false;
    try {
      await saveDraft((tx) => addPerson(tx, { name: { given: "Anna" } }));
    } catch {
      failed = true;
    }
    expect(failed).toBe(true);
    expect(await storedNames(store)).toEqual([]);
  });

  test("a file is stored at once, also when a page is opened meanwhile", async () => {
    const { files, store } = await openProject();
    const slow = holdingBack(files);
    const taking = takeInFiles(
      { files: slow.files, store },
      [letter("Brief")],
      { playbackCopies: false }
    );
    await slow.reached;
    beginDraft();
    slow.letThrough();

    expect(await taking).toHaveLength(1);
    expect(await files.list()).toHaveLength(1);
  });
});
