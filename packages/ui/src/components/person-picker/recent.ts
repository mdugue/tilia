import { createLocalStorage } from "@ui-sdk/core";

const MAX_PICKS = 12;
const STORAGE_PREFIX = "tilia.picked.";
const picksOf = (projectId: string) =>
  createLocalStorage(STORAGE_PREFIX + projectId);

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((entry) => typeof entry === "string");

/** Persons recently chosen in a picker of this project, newest first. */
export const readPicks = (projectId: string | null): string[] => {
  if (!projectId) {
    return [];
  }
  try {
    const raw = picksOf(projectId).get();
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return isIdList(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const withPick = (
  picks: readonly string[],
  personId: string
): string[] =>
  [personId, ...picks.filter((id) => id !== personId)].slice(0, MAX_PICKS);

export const rememberPick = (
  projectId: string | null,
  personId: string
): void => {
  if (!projectId) {
    return;
  }
  picksOf(projectId).set(
    JSON.stringify(withPick(readPicks(projectId), personId))
  );
};
