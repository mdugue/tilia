import type { ProjectRef } from "@urahn/core";
import { STORAGE_KEYS } from "@urahn/ui/storage-keys";

/** A stored OPFS project. Folder projects live in IndexedDB (handles). */
export interface RegistryEntry {
  id: string;
  name: string;
  updatedAt: number;
}

/** The slice of `localStorage` the registry needs; tests pass a `Map`. */
export interface KeyValueStore {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export const REGISTRY_KEY = STORAGE_KEYS.projects;
const REGISTRY_VERSION = 1;

const isEntry = (value: unknown): value is RegistryEntry => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  return (
    "id" in value &&
    typeof value.id === "string" &&
    value.id.length > 0 &&
    "name" in value &&
    typeof value.name === "string" &&
    "updatedAt" in value &&
    typeof value.updatedAt === "number"
  );
};

export const serialiseRegistry = (entries: readonly RegistryEntry[]): string =>
  JSON.stringify({
    projects: entries.map(({ id, name, updatedAt }) => ({
      id,
      name,
      updatedAt,
    })),
    version: REGISTRY_VERSION,
  });

/** Tolerant parser: corrupt or foreign data yields an empty registry. */
export const parseRegistry = (text: string | null): RegistryEntry[] => {
  if (!text) {
    return [];
  }
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    return [];
  }
  if (typeof parsed !== "object" || parsed === null) {
    return [];
  }
  if (!("projects" in parsed && Array.isArray(parsed.projects))) {
    return [];
  }
  const seen = new Set<string>();
  const entries: RegistryEntry[] = [];
  for (const candidate of parsed.projects as unknown[]) {
    if (isEntry(candidate) && !seen.has(candidate.id)) {
      seen.add(candidate.id);
      entries.push({
        id: candidate.id,
        name: candidate.name,
        updatedAt: candidate.updatedAt,
      });
    }
  }
  return entries;
};

export const upsertEntry = (
  entries: readonly RegistryEntry[],
  entry: RegistryEntry
): RegistryEntry[] => [
  ...entries.filter((existing) => existing.id !== entry.id),
  entry,
];

export const removeEntry = (
  entries: readonly RegistryEntry[],
  id: string
): RegistryEntry[] => entries.filter((existing) => existing.id !== id);

export const toProjectRef = (
  entry: RegistryEntry,
  location: ProjectRef["location"]
): ProjectRef => ({
  id: entry.id,
  location,
  name: entry.name,
  updatedAt: entry.updatedAt,
});

/** Newest first. */
export const sortProjects = (refs: readonly ProjectRef[]): ProjectRef[] =>
  [...refs].toSorted(
    (left, right) => (right.updatedAt ?? 0) - (left.updatedAt ?? 0)
  );

export interface ProjectRegistry {
  list: () => RegistryEntry[];
  upsert: (entry: RegistryEntry) => void;
  remove: (id: string) => void;
}

export const createRegistry = (store: KeyValueStore): ProjectRegistry => {
  const list = (): RegistryEntry[] =>
    parseRegistry(store.getItem(REGISTRY_KEY));
  const save = (entries: readonly RegistryEntry[]): void => {
    store.setItem(REGISTRY_KEY, serialiseRegistry(entries));
  };
  return {
    list,
    remove: (id) => {
      save(removeEntry(list(), id));
    },
    upsert: (entry) => {
      save(upsertEntry(list(), entry));
    },
  };
};

/** Registry for the memory fallback: forgotten together with the data. */
export const createMemoryStore = (): KeyValueStore => {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
  };
};
