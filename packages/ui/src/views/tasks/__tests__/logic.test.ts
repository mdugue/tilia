import { describe, expect, test } from "bun:test";

import { createDemoTree, openTreeStore, setTaskStatus } from "@tilia/core";
import type { TreeSnapshot } from "@tilia/core";
import { createBunSqliteTestAdapter } from "@tilia/core/testing";

import {
  DEFAULT_TASK_FILTER,
  filterTasks,
  matchesStatus,
  statusCounts,
} from "../logic";

const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  return { snapshot: await store.snapshot(), store };
};

const taskId = (snapshot: TreeSnapshot, title: string): string => {
  for (const task of snapshot.tasks.values()) {
    if (task.title.startsWith(title)) {
      return task.id;
    }
  }
  throw new Error(`No task titled ${title}`);
};

const titles = (tasks: readonly { title: string }[]): string[] =>
  tasks.map((task) => task.title);

describe("filterTasks", () => {
  test("shows open and in-progress tasks by default, urgent first", async () => {
    const { snapshot } = await loadDemo();
    const tasks = filterTasks(snapshot.tasks.values(), DEFAULT_TASK_FILTER);
    expect(tasks).toHaveLength(5);
    expect(tasks[0]?.title).toBe(
      "Sterbedatum von Johann Christoph Lindner klären"
    );
    expect(tasks.at(-1)?.priority).toBe("low");
    expect(tasks.map((task) => task.priority)).toEqual([
      "high",
      "normal",
      "normal",
      "normal",
      "low",
    ]);
  });

  test("follows status changes", async () => {
    const { snapshot, store } = await loadDemo();
    const done = taskId(snapshot, "Familienbibel");
    const dismissed = taskId(snapshot, "US Census");
    await store.write((tx) => {
      setTaskStatus(tx, done, "done");
      setTaskStatus(tx, dismissed, "dismissed");
    });
    const after = await store.snapshot();
    const by = (status: typeof DEFAULT_TASK_FILTER.status) =>
      titles(
        filterTasks(after.tasks.values(), { ...DEFAULT_TASK_FILTER, status })
      );
    expect(by("active")).toHaveLength(3);
    expect(by("done")).toEqual(["Familienbibel digitalisieren"]);
    expect(by("dismissed")).toEqual([
      "US Census 1860–1900 nach Emily Baker durchsuchen",
    ]);
    expect(by("in_progress")).toEqual([
      "Adoptionsakte im Stadtarchiv Dresden bestellen",
    ]);
    expect(by("open")).toHaveLength(2);
    expect(by("all")).toHaveLength(5);
    expect(after.tasks.get(done)?.completedAt).not.toBeNull();
    expect(statusCounts(after.tasks.values())).toEqual({
      active: 3,
      all: 5,
      dismissed: 1,
      done: 1,
      in_progress: 1,
      open: 2,
    });
  });

  test("filters by priority", async () => {
    const { snapshot } = await loadDemo();
    expect(
      titles(
        filterTasks(snapshot.tasks.values(), {
          ...DEFAULT_TASK_FILTER,
          priority: "high",
        })
      )
    ).toEqual(["Sterbedatum von Johann Christoph Lindner klären"]);
    expect(
      filterTasks(snapshot.tasks.values(), {
        ...DEFAULT_TASK_FILTER,
        priority: "normal",
      })
    ).toHaveLength(3);
  });

  test("searches title and description without diacritics", async () => {
    const { snapshot } = await loadDemo();
    const find = (query: string) =>
      titles(
        filterTasks(snapshot.tasks.values(), { ...DEFAULT_TASK_FILTER, query })
      );
    expect(find("klaren")).toEqual([
      "Sterbedatum von Johann Christoph Lindner klären",
    ]);
    // Only the description mentions the neighbouring parishes.
    expect(find("nachbarpfarreien")).toEqual([
      "Herkunft der Familie Lindner vor 1727",
    ]);
    expect(find("lindner 1727")).toHaveLength(1);
    expect(find("lindner")).toHaveLength(2);
    expect(find("gibt es nicht")).toEqual([]);
  });

  test("combines all filters", async () => {
    const { snapshot } = await loadDemo();
    expect(
      filterTasks(snapshot.tasks.values(), {
        priority: "low",
        query: "census",
        status: "open",
      })
    ).toHaveLength(1);
    expect(
      filterTasks(snapshot.tasks.values(), {
        priority: "high",
        query: "census",
        status: "open",
      })
    ).toEqual([]);
  });
});

describe("matchesStatus", () => {
  test("maps the combined filters", () => {
    expect(matchesStatus("open", "active")).toBe(true);
    expect(matchesStatus("in_progress", "active")).toBe(true);
    expect(matchesStatus("done", "active")).toBe(false);
    expect(matchesStatus("dismissed", "all")).toBe(true);
    expect(matchesStatus("done", "open")).toBe(false);
    expect(matchesStatus("done", "done")).toBe(true);
  });
});
