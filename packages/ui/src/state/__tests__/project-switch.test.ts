import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";

import {
  addPerson,
  DraftUnsupportedError,
  exportUrahnArchive,
  openTreeStore,
} from "@urahn/core";
import type { OpenProject, TreeStore, UrahnPlatform } from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

import {
  beginDraft,
  createProject,
  endDraft,
  exportProject,
  mutate,
  recentHistory,
  refresh,
  saveDraft,
  stepHistory,
  storedMergeBases,
  useApp,
} from "../app";
import { retryLinkedFile, useLinkedFile } from "../linked-file";
import { loadLinkedFile } from "../opening";
import { guardNavigation } from "../router";

const projectOf = (id: string, sqlite?: Uint8Array): OpenProject => ({
  db: createBunSqliteTestAdapter(sqlite),
  media: createMemoryMediaStore(),
  ref: { id, location: "opfs", name: id },
});

const add = async (given: string): Promise<void> => {
  await mutate((tx) => addPerson(tx, { name: { given } }));
};

const namesIn = async (store: TreeStore): Promise<string[]> => {
  const snapshot = await store.snapshot();
  return [...snapshot.namesByPerson.values()]
    .flat()
    .map((name) => name.given ?? "")
    .toSorted();
};

const shownNames = (): string[] =>
  [...(useApp.getState().snapshot?.namesByPerson.values() ?? [])]
    .flat()
    .map((name) => name.given ?? "")
    .toSorted();

/** Puts a project into the app's state, as if it had been opened. */
const show = async (project: OpenProject): Promise<TreeStore> => {
  const store = await openTreeStore(project.db, { name: project.ref.name });
  useApp.setState({ blankId: null, draft: null, project, store });
  await refresh();
  return store;
};

/** Runs the app on a platform that has only these parts. */
const runOn = (parts: object): void => {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the app asks for no other part here
  useApp.setState({ platform: parts as UrahnPlatform });
};

/** A platform that says what it deletes; its new projects open when let to. */
const platformOf = (linkedFiles?: object) => {
  const deleted: string[] = [];
  const reached = Promise.withResolvers<null>();
  const gate = Promise.withResolvers<null>();
  let made = 0;
  const make = async (sqlite?: Uint8Array): Promise<OpenProject> => {
    made += 1;
    const project = await Promise.resolve(projectOf(`new-${made}`, sqlite));
    const { db } = project;
    return {
      ...project,
      db: {
        ...db,
        query: async (statement) => {
          reached.resolve(null);
          await gate.promise;
          return await db.query(statement);
        },
      },
    };
  };
  const platform = {
    createProject: async () => await make(),
    deleteProject: async (ref: { id: string }) => {
      await Promise.resolve();
      deleted.push(ref.id);
    },
    importProject: async (_name: string, sqlite: Uint8Array) =>
      await make(sqlite),
    kind: "web",
    linkedFiles,
    listProjects: async () => await Promise.resolve([]),
    openDatabaseCopy: async (sqlite: Uint8Array) =>
      await Promise.resolve(createBunSqliteTestAdapter(sqlite)),
  };
  runOn(platform);
  return {
    deleted,
    letThrough: () => {
      gate.resolve(null);
    },
    reached: reached.promise,
  };
};

const openId = (): string | undefined => useApp.getState().project?.ref.id;

const HOST = [
  "location",
  "history",
  "HashChangeEvent",
  "localStorage",
] as const;
const before = HOST.map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const
);

beforeAll(() => {
  const host = {
    HashChangeEvent: class extends Event {},
    history: { replaceState: () => null, state: null },
    localStorage: {
      getItem: () => null,
      removeItem: () => null,
      setItem: () => null,
    },
    location: { hash: "" },
  };
  for (const name of HOST) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value: host[name],
      writable: true,
    });
  }
});

afterAll(() => {
  for (const [name, descriptor] of before) {
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      Reflect.deleteProperty(globalThis, name);
    }
  }
  useApp.setState({ platform: null, project: null, store: null });
});

let removeGuard = (): void => undefined;

beforeEach(() => {
  endDraft();
});

afterEach(() => {
  removeGuard();
  endDraft();
});

describe("another project opens", () => {
  test("a tree still being read does not take the place of the new one", async () => {
    const slow = Promise.withResolvers<null>();
    const large = await show(projectOf("large"));
    await add("Anna");
    useApp.setState({
      store: {
        ...large,
        rows: async () => {
          await slow.promise;
          return await large.rows();
        },
      },
    });
    const reading = refresh();
    await show(projectOf("small"));
    slow.resolve(null);
    await reading;
    expect(openId()).toBe("small");
    expect(shownNames()).toEqual([]);
  });

  test("what is entered while it is being made is stored first", async () => {
    const { letThrough, reached } = platformOf();
    const store = await show(projectOf("old"));
    let stored: string[] = [];
    const making = createProject("Neu");
    await reached;
    beginDraft();
    removeGuard = guardNavigation(async () => {
      await saveDraft();
      stored = await namesIn(store);
      return true;
    });
    await add("Anna");
    letThrough();
    await making;
    expect(stored).toEqual(["Anna"]);
    expect(openId()).toBe("new-1");
  });

  test("a page that cannot be left keeps its project and its draft", async () => {
    const { deleted, letThrough, reached } = platformOf();
    await show(projectOf("old"));
    const making = Promise.allSettled([createProject("Neu")]);
    await reached;
    beginDraft();
    removeGuard = guardNavigation(async () => await Promise.resolve(false));
    await add("Anna");
    letThrough();
    const [outcome] = await making;
    expect(outcome.status === "rejected" && outcome.reason).toBeInstanceOf(
      DraftUnsupportedError
    );
    expect(openId()).toBe("old");
    expect(shownNames()).toEqual(["Anna"]);
    expect(deleted).toEqual(["new-1"]);
  });

  test("the empty project stays when something was entered meanwhile", async () => {
    const { deleted, letThrough, reached } = platformOf();
    await show(projectOf("blank"));
    useApp.setState({ blankId: "blank" });
    const making = createProject("Neu");
    await reached;
    await add("Anna");
    letThrough();
    await making;
    expect(openId()).toBe("new-1");
    expect(deleted).toEqual([]);
  });
});

describe("the list of the change history", () => {
  test("holds every undone step, so the way to one is counted right", async () => {
    const store = await show(projectOf("old"));
    const steps = 45;
    for (let step = 1; step <= steps; step += 1) {
      await add(`Person ${step}`);
    }
    await stepHistory("undo", steps - 1);
    const entries = await recentHistory(store);
    expect(entries.filter((entry) => entry.undone)).toHaveLength(steps - 1);
    // The step in effect is there as well, to go on from.
    expect(entries.at(-1)?.undone).toBe(false);
  });
});

describe("a file that is written while another project opens", () => {
  test("never gets the other project's tree", async () => {
    const picked = Promise.withResolvers<null>();
    const opened = Promise.withResolvers<null>();
    let written: unknown = null;
    platformOf({
      write: async (_projectId: string, bytes: () => Promise<Uint8Array>) => {
        opened.resolve(null);
        await picked.promise;
        written = await bytes().catch((error: unknown) => error);
        return "failed";
      },
    });
    await show(projectOf("old"));
    useLinkedFile.setState({ file: { canRename: false, name: "old.urahn" } });
    const writing = retryLinkedFile();
    await opened.promise;
    await show(projectOf("new"));
    picked.resolve(null);
    await writing;
    useLinkedFile.setState({ file: null, problem: null });
    expect(written).toBeInstanceOf(Error);
  });

  test("leaves no stand of its tree in the other project", async () => {
    const asked = Promise.withResolvers<null>();
    const saved = Promise.withResolvers<boolean>();
    runOn({
      files: {
        saveFile: async () => {
          asked.resolve(null);
          return await saved.promise;
        },
      },
      kind: "web",
    });
    await show(projectOf("old"));
    await add("Anna");
    const exporting = exportProject("gedcom-7.0");
    await asked.promise;
    await show(projectOf("new"));
    saved.resolve(true);
    expect(await exporting).toBe(true);
    expect(await storedMergeBases()).toEqual([]);
  });
});

/** The project's own file, which went on from the project's state. */
const fileAhead = async ({ db, media }: OpenProject) => {
  const copy = createBunSqliteTestAdapter(await db.exportBytes());
  const store = await openTreeStore(copy);
  await store.write((tx) => addPerson(tx, { name: { given: "Karl" } }));
  const bytes = await exportUrahnArchive({ db: copy, media, name: "Lindner" });
  const name = "Lindner.urahn";
  const linked = { canRename: false, name, problem: null };
  return {
    read: async () =>
      await Promise.resolve({
        file: { bytes, name },
        place: { linkTo: async () => await Promise.resolve(linked), name },
      }),
  };
};

/** The project "old" with Anna, whose own file holds Karl as well. */
const openWithFileAhead = async () => {
  const project = projectOf("old");
  await show(project);
  await add("Anna");
  const platform = platformOf(await fileAhead(project));
  return { ...platform, project };
};

describe("a project's own file that is ahead of it", () => {
  test("takes its place", async () => {
    const { deleted, letThrough } = await openWithFileAhead();
    letThrough();
    await loadLinkedFile();
    expect(shownNames()).toEqual(["Anna", "Karl"]);
    expect(deleted).toEqual(["old"]);
  });

  test("does not take the place of what a page held", async () => {
    const { deleted, letThrough } = await openWithFileAhead();
    letThrough();
    beginDraft();
    await add("Berta");
    removeGuard = guardNavigation(async () => {
      await saveDraft();
      return true;
    });
    // Both went on now, so it asks: without the dialog here, that fails.
    await loadLinkedFile().catch(() => null);
    expect(openId()).toBe("old");
    expect(shownNames()).toEqual(["Anna", "Berta"]);
    expect(deleted).toEqual([]);
  });

  test("leaves the project there when it was worked on meanwhile", async () => {
    const { deleted, letThrough, project, reached } = await openWithFileAhead();
    const loading = loadLinkedFile();
    await reached;
    await add("Berta");
    letThrough();
    await loading;
    expect(shownNames()).toEqual(["Anna", "Karl"]);
    expect(deleted).toEqual([]);
    expect(project.ref.id).toBe("old");
  });
});
