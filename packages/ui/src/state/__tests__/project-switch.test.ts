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
import type {
  LinkedFileChoice,
  OpenProject,
  ProjectRef,
  TreeStore,
  UrahnPlatform,
} from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

import {
  beforeProjectCloses,
  beginDraft,
  createProject,
  deleteProject,
  endDraft,
  exportProject,
  mutate,
  mutateMany,
  recentHistory,
  refresh,
  saveDraft,
  stepHistory,
  stepRecent,
  storedMergeBases,
  undo,
  useApp,
} from "../app";
import {
  linkProjectFile,
  retryLinkedFile,
  useLinkedFile,
} from "../linked-file";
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

/** Where a file lies; `tied` gets the projects it is tied to. */
const placeOf = (name: string, tied: string[]): LinkedFileChoice => ({
  linkTo: async (projectId) => {
    tied.push(projectId);
    return await Promise.resolve({ canRename: false, name, problem: null });
  },
  name,
});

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
    platform,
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
    // The project's file is written before it closes, with that in it.
    let settled: string[] = [];
    const stopSettling = beforeProjectCloses(async () => {
      settled = await namesIn(store);
    });
    letThrough();
    await making;
    stopSettling();
    expect(stored).toEqual(["Anna"]);
    expect(settled).toEqual(["Anna"]);
    expect(openId()).toBe("new-1");
  });

  test("waits for work in several steps on the one before", async () => {
    const { letThrough } = platformOf();
    const store = await show(projectOf("old"));
    const indexing = Promise.withResolvers<null>();
    useApp.setState({
      store: {
        ...store,
        rebuildSearchIndex: async () => {
          await indexing.promise;
          await store.rebuildSearchIndex();
        },
      },
    });
    const filling = mutateMany((tx) => {
      addPerson(tx, { name: { given: "Anna" } });
    });
    const making = createProject("Neu");
    letThrough();
    await Bun.sleep(20);
    expect(openId()).toBe("old");
    indexing.resolve(null);
    await filling;
    await making;
    expect(openId()).toBe("new-1");
  });

  test.each([
    { others: ["b", "c"], removed: "", tried: "b" },
    // Without another project it is an empty one, which goes again.
    { others: [], removed: "new-1", tried: "" },
  ])(
    "a page that cannot be left calls its project's deletion off: %j",
    async ({ others, removed, tried }) => {
      const { deleted, letThrough, platform } = platformOf();
      letThrough();
      const opened: string[] = [];
      // The page is worked on once more before the other project is there.
      runOn({
        ...platform,
        createProject: async () => {
          await add("Berta");
          return await platform.createProject();
        },
        openProject: async ({ id }: ProjectRef) => {
          opened.push(id);
          await add("Berta");
          return projectOf(id);
        },
      });
      const project = projectOf("old");
      await show(project);
      useApp.setState({ projects: others.map((id) => projectOf(id).ref) });
      beginDraft();
      await add("Anna");
      let asked = 0;
      removeGuard = guardNavigation(async () => {
        asked += 1;
        return await Promise.resolve(asked === 1);
      });
      const [outcome] = await Promise.allSettled([deleteProject(project.ref)]);
      useApp.setState({ projects: [] });
      expect(outcome.status).toBe("rejected");
      expect(openId()).toBe("old");
      expect(shownNames()).toEqual(["Anna", "Berta"]);
      expect(opened.join(",")).toBe(tried);
      expect(deleted.join(",")).toBe(removed);
    }
  );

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
    await stepHistory("undo", steps - 1, useApp.getState().revision);
    const entries = await recentHistory(store);
    expect(entries.filter((entry) => entry.undone)).toHaveLength(steps - 1);
    // The step in effect is there as well, to go on from.
    expect(entries.at(-1)?.undone).toBe(false);
  });

  test("a double click on a step goes there once", async () => {
    await show(projectOf("old"));
    for (const given of ["Anna", "Berta", "Clara"]) {
      await add(given);
    }
    const { revision } = useApp.getState();
    await Promise.all([
      stepHistory("undo", 1, revision),
      stepHistory("undo", 1, revision),
    ]);
    expect(shownNames()).toEqual(["Anna", "Berta"]);
  });

  test("the keys name what they took back, also right after the button", async () => {
    const store = await show(projectOf("old"));
    for (const given of ["Anna", "Berta", "Clara"]) {
      await add(given);
    }
    const [, second] = await store.history();
    const [, stepped] = await Promise.all([undo(), stepRecent("undo")]);
    expect(stepped?.kind === "stored" && stepped.entry?.id).toBe(second?.id);
    expect(shownNames()).toEqual(["Anna"]);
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

  test("is still the file of the project it was chosen for", async () => {
    const asked = Promise.withResolvers<null>();
    const chosen = Promise.withResolvers<null>();
    const tied: string[] = [];
    platformOf({
      choose: async () => {
        asked.resolve(null);
        await chosen.promise;
        return { owners: [], place: placeOf("old.urahn", tied) };
      },
      write: async () => await Promise.resolve("written"),
    });
    await show(projectOf("old"));
    const linking = linkProjectFile();
    await asked.promise;
    await show(projectOf("new"));
    chosen.resolve(null);
    await linking;
    expect(tied).toEqual(["old"]);
    expect(useLinkedFile.getState().file).toBeNull();
  });
});

/** A platform's own file of the project, as the project is in `db`. */
const ownFile = async (
  { db, media }: Pick<OpenProject, "db" | "media">,
  tied: string[] = []
) => {
  const bytes = await exportUrahnArchive({ db, media, name: "Lindner" });
  const name = "Lindner.urahn";
  return {
    read: async () =>
      await Promise.resolve({
        file: { bytes, name },
        place: placeOf(name, tied),
      }),
  };
};

/** The project's own file, which went on from the project's state. */
const fileAhead = async ({ db, media }: OpenProject) => {
  const copy = createBunSqliteTestAdapter(await db.exportBytes());
  const store = await openTreeStore(copy);
  await store.write((tx) => addPerson(tx, { name: { given: "Karl" } }));
  return await ownFile({ db: copy, media });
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

test("a file read for a project is not tied to one opened meanwhile", async () => {
  const project = projectOf("old");
  await show(project);
  await add("Anna");
  const tied: string[] = [];
  const file = await ownFile(project, tied);
  // The project went on, so its own file is to be brought up to it.
  await add("Berta");
  const comparing = Promise.withResolvers<null>();
  const compared = Promise.withResolvers<null>();
  platformOf(file);
  const { platform } = useApp.getState();
  runOn({
    ...platform,
    openDatabaseCopy: async (sqlite: Uint8Array) => {
      comparing.resolve(null);
      await compared.promise;
      return createBunSqliteTestAdapter(sqlite);
    },
  });
  const loading = loadLinkedFile();
  await comparing.promise;
  await show(projectOf("new"));
  compared.resolve(null);
  await loading;
  expect(tied).toEqual([]);
});
