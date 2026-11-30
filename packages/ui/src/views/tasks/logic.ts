import { normalizeName } from "@tilia/core";
import type { ResearchTask, TaskPriority, TaskStatus } from "@tilia/core";

/** `active` = open or in progress, the default working set. */
export type StatusFilter = "active" | TaskStatus | "all";

export const STATUS_FILTERS: readonly StatusFilter[] = [
  "active",
  "open",
  "in_progress",
  "done",
  "dismissed",
  "all",
];

export interface TaskFilter {
  status: StatusFilter;
  priority: TaskPriority | "all";
  query: string;
}

export const DEFAULT_TASK_FILTER: TaskFilter = {
  priority: "all",
  query: "",
  status: "active",
};

const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 0,
  low: 2,
  normal: 1,
};

export const matchesStatus = (
  status: TaskStatus,
  filter: StatusFilter
): boolean => {
  if (filter === "all") {
    return true;
  }
  if (filter === "active") {
    return status === "open" || status === "in_progress";
  }
  return status === filter;
};

/** Matching tasks, most urgent first, then most recently touched. */
export const filterTasks = (
  tasks: Iterable<ResearchTask>,
  filter: TaskFilter
): ResearchTask[] => {
  const tokens = normalizeName(filter.query).split(" ").filter(Boolean);
  const result: ResearchTask[] = [];
  for (const task of tasks) {
    const priorityOk =
      filter.priority === "all" || task.priority === filter.priority;
    if (priorityOk && matchesStatus(task.status, filter.status)) {
      const text =
        tokens.length > 0
          ? normalizeName(`${task.title} ${task.description ?? ""}`)
          : "";
      if (tokens.every((token) => text.includes(token))) {
        result.push(task);
      }
    }
  }
  return result.toSorted(
    (a, b) =>
      PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
      b.updatedAt - a.updatedAt ||
      a.id.localeCompare(b.id)
  );
};

/** How many tasks each status filter would show (ignoring other filters). */
export const statusCounts = (
  tasks: Iterable<ResearchTask>
): Record<StatusFilter, number> => {
  const counts: Record<StatusFilter, number> = {
    active: 0,
    all: 0,
    dismissed: 0,
    done: 0,
    in_progress: 0,
    open: 0,
  };
  for (const task of tasks) {
    counts.all += 1;
    counts[task.status] += 1;
    if (matchesStatus(task.status, "active")) {
      counts.active += 1;
    }
  }
  return counts;
};
