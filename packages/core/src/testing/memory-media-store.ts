import type { MediaFileRef, MediaStoreAdapter } from "../ports";

const keyOf = (ref: MediaFileRef): string => `${ref.sha256}.${ref.extension}`;

/** In-memory `MediaStoreAdapter` for tests. */
export const createMemoryMediaStore = (): MediaStoreAdapter => {
  const files = new Map<string, Uint8Array>();
  return {
    delete: async (ref) => {
      await Promise.resolve();
      files.delete(keyOf(ref));
    },
    get: async (ref) => await Promise.resolve(files.get(keyOf(ref)) ?? null),
    has: async (ref) => await Promise.resolve(files.has(keyOf(ref))),
    list: async () => {
      await Promise.resolve();
      return [...files.keys()].map((key) => {
        const dot = key.indexOf(".");
        return { extension: key.slice(dot + 1), sha256: key.slice(0, dot) };
      });
    },
    put: async (ref, bytes) => {
      await Promise.resolve();
      files.set(keyOf(ref), bytes);
    },
  };
};
