import { createLocalStorage } from "@ui-sdk/core";

/**
 * What the overview remembers of its figures on this device: their values
 * when it was last shown, and which of them changed since, so a new
 * longest life or a larger family is shown first for the rest of that day.
 */
export interface SeenFigures {
  day: number;
  values: Record<string, string>;
  changed: string[];
}

const STORAGE_PREFIX = "tilia.figures.";
const seenOf = (projectId: string) =>
  createLocalStorage(STORAGE_PREFIX + projectId);

const isSeen = (value: unknown): value is SeenFigures =>
  typeof value === "object" &&
  value !== null &&
  "day" in value &&
  "values" in value &&
  "changed" in value &&
  typeof value.day === "number" &&
  typeof value.values === "object" &&
  value.values !== null &&
  Array.isArray(value.changed);

export const readSeen = (projectId: string): SeenFigures | null => {
  try {
    const raw = seenOf(projectId).get();
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    return isSeen(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const writeSeen = (projectId: string, seen: SeenFigures): void => {
  seenOf(projectId).set(JSON.stringify(seen));
};

/**
 * The figures that changed since they were last seen: against the last
 * visit on a new day, gathered over the day on the same one. A figure
 * seen for the first time has not changed.
 */
export const noteFigures = (
  stored: SeenFigures | null,
  values: Record<string, string>,
  day: number
): SeenFigures => {
  if (!stored) {
    return { changed: [], day, values };
  }
  const differ = Object.keys(values).filter(
    (key) => key in stored.values && stored.values[key] !== values[key]
  );
  const changed =
    stored.day === day ? [...new Set([...stored.changed, ...differ])] : differ;
  return { changed, day, values };
};
