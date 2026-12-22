import { afterEach, describe, expect, test } from "bun:test";

import { addPerson, openTreeStore } from "@urahn/core";
import type { OpenProject, UrahnPlatform } from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

import {
  beginDraft,
  endDraft,
  mutate,
  openProject,
  stepRecent,
  takeBack,
  useApp,
} from "../app";
import { asOneStep, recordStep, stepCounts } from "../draft-steps";
import { formatRoute } from "../router";

// Opening a project leads to its overview; here the address is there already.
// oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only the address is read
globalThis.location ??= {
  hash: formatRoute({ view: "overview" }),
} as unknown as Location;

/** Opens a project the way the app does, after one stored person. */
const openWithHistory = async (): Promise<void> => {
  const db = createBunSqliteTestAdapter();
  const before = await openTreeStore(db, { name: "Test" });
  await before.write((tx) => addPerson(tx, { sex: "F" }));
  // A clock moves on between an earlier session and this one.
  await Bun.sleep(2);
  const project: OpenProject = {
    db,
    media: createMemoryMediaStore(),
    ref: { id: "test", location: "opfs", name: "Test" },
  };
  const platform: Partial<UrahnPlatform> = {
    listProjects: async () => await Promise.resolve([project.ref]),
    openProject: async () => await Promise.resolve(project),
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- opening is all this test asks of a platform
  useApp.setState({ platform: platform as UrahnPlatform });
  await openProject(project.ref);
};

const persons = (): number => useApp.getState().snapshot?.persons.size ?? 0;
const actions = (): number => useApp.getState().draft?.length ?? 0;

const ignore = (): void => {
  // A step whose effect the test does not look at.
};

/** A choice of sex going from "M" to `after`. */
const sexStep = (after: string) => ({
  key: "sex",
  redo: ignore,
  states: { after, before: "M" },
  undo: ignore,
});

afterEach(() => {
  endDraft();
});

describe("Cmd/Ctrl+Z on an edit page", () => {
  test("steps back and forward through the draft's actions", async () => {
    await openWithHistory();
    beginDraft();
    await mutate((tx) => addPerson(tx, { sex: "M" }));
    await mutate((tx) => addPerson(tx, { sex: "X" }));
    expect(persons()).toBe(3);

    expect(await stepRecent("undo")).toEqual({ kind: "draft" });
    expect(actions()).toBe(1);
    expect(persons()).toBe(2);
    expect(await stepRecent("redo")).toEqual({ kind: "draft" });
    expect(actions()).toBe(2);

    await stepRecent("undo");
    await mutate((tx) => addPerson(tx, { sex: "U" }));
    // A new step drops what could have been redone.
    expect(await stepRecent("redo")).toBeNull();
    expect(stepCounts()).toEqual({ back: 2, forward: 0 });

    endDraft();
    expect(stepCounts()).toEqual({ back: 0, forward: 0 });
    expect(persons()).toBe(1);
  });

  test("brings back a row that was taken back", async () => {
    await openWithHistory();
    beginDraft();
    await mutate((tx) => addPerson(tx, { sex: "M" }));
    const [action] = useApp.getState().draft ?? [];
    takeBack(action?.id ?? "");
    expect(actions()).toBe(0);
    await stepRecent("undo");
    expect(actions()).toBe(1);
  });

  test("joins typing into one field into one step", async () => {
    await openWithHistory();
    beginDraft();
    const shown: string[] = [];
    for (const value of ["A", "An", "Ann"]) {
      recordStep({
        key: "given",
        states: { after: value, before: "" },
        redo: () => {
          shown.push(value);
        },
        undo: () => {
          shown.push("before");
        },
      });
    }
    recordStep({
      key: "surname",
      states: { after: "Wolf", before: "" },
      redo: () => {
        shown.push("surname");
      },
      undo: () => {
        shown.push("no surname");
      },
    });
    expect(stepCounts().back).toBe(2);

    await stepRecent("undo");
    await stepRecent("undo");
    await stepRecent("redo");
    expect(shown).toEqual(["no surname", "before", "Ann"]);
  });
});

test("an action and the fields it fills go back in one step", async () => {
  await openWithHistory();
  beginDraft();
  recordStep(sexStep("F"));
  const shown: string[] = [];
  await asOneStep(async () => {
    await mutate((tx) => addPerson(tx, { sex: "M" }));
    recordStep({
      ...sexStep("X"),
      redo: () => {
        shown.push("redone");
      },
      undo: () => {
        shown.push("undone");
      },
    });
  });
  // Typing on in the same field is a step of its own.
  recordStep(sexStep("U"));
  expect(stepCounts().back).toBe(3);

  await stepRecent("undo");
  await stepRecent("undo");
  expect(persons()).toBe(1);
  await stepRecent("redo");
  expect(persons()).toBe(2);
  expect(shown).toEqual(["undone", "redone"]);

  await asOneStep(async () => {
    await Promise.resolve();
  });
  expect(stepCounts().back).toBe(2);
});

test("a field set to what it held is no step", async () => {
  await openWithHistory();
  beginDraft();
  recordStep(sexStep("X"));
  await stepRecent("undo");
  recordStep(sexStep("M"));
  // What could be redone is still there.
  expect(stepCounts()).toEqual({ back: 0, forward: 1 });
});

test("presses faster than a stored step each take one", async () => {
  await openWithHistory();
  await mutate((tx) => addPerson(tx, { sex: "M" }));
  await mutate((tx) => addPerson(tx, { sex: "X" }));
  const [first, second] = await Promise.all([
    stepRecent("undo"),
    stepRecent("undo"),
  ]);
  expect(first?.kind).toBe("stored");
  expect(second?.kind).toBe("stored");
  expect(persons()).toBe(1);
});

describe("Cmd/Ctrl+Z without an edit page", () => {
  test("undoes only what was done since the project was opened", async () => {
    await openWithHistory();
    expect(await stepRecent("undo")).toBeNull();
    expect(useApp.getState().undoDepth).toBe(1);

    await mutate((tx) => addPerson(tx, { sex: "M" }));
    const undone = await stepRecent("undo");
    expect(undone?.kind).toBe("stored");
    expect(persons()).toBe(1);
    expect(await stepRecent("undo")).toBeNull();

    const redone = await stepRecent("redo");
    expect(redone?.kind).toBe("stored");
    expect(persons()).toBe(2);
  });
});
