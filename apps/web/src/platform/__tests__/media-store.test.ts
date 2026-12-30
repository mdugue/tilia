import { describe, expect, test } from "bun:test";

import { mediaPath } from "../media-path";
import { createDirectoryMediaStore } from "../media-store";
import type { FileWriter } from "../media-store";
import { rejectionOf } from "./helpers";

const REF = { extension: "jpg", sha256: "a1".repeat(32) };
const BYTES = new Uint8Array([1, 2, 3]);

const missing = (): Error =>
  Object.assign(new Error("missing"), { name: "NotFoundError" });

/** One shard of the browser's own storage; a file exists once it is asked for. */
const fakeStorage = () => {
  const files = new Map<string, Uint8Array>();
  const fileHandle = (name: string) => ({
    getFile: async () =>
      await Promise.resolve(new Blob([new Uint8Array(files.get(name) ?? [])])),
    name,
  });
  const directory = {
    getDirectoryHandle: async () => await Promise.resolve(directory),
    getFileHandle: async (name: string, options?: { create?: boolean }) => {
      await Promise.resolve();
      if (!files.has(name)) {
        if (!options?.create) {
          throw missing();
        }
        files.set(name, new Uint8Array());
      }
      return fileHandle(name);
    },
    removeEntry: async (name: string) => {
      await Promise.resolve();
      if (!files.delete(name)) {
        throw missing();
      }
    },
  };
  const write: FileWriter = async (handle, _location, bytes) => {
    await Promise.resolve();
    files.set(handle.name, bytes);
  };
  // SAFETY: the store only calls the methods the fake has.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a fake of three methods
  const root = directory as unknown as FileSystemDirectoryHandle;
  const storeWith = (writer: FileWriter = write) =>
    createDirectoryMediaStore(async () => await Promise.resolve(root), writer);
  return { files, storeWith };
};

describe("media store of the browser", () => {
  test("a write that fails leaves no file behind", async () => {
    const { files, storeWith } = fakeStorage();
    const failing = storeWith(async () => {
      await Promise.resolve();
      throw new Error("QuotaExceededError");
    });
    expect(await rejectionOf(failing.put(REF, BYTES))).toBe(
      "QuotaExceededError"
    );
    expect([...files.keys()]).toEqual([]);
  });

  test("a second write that fails leaves the stored file alone", async () => {
    const { files, storeWith } = fakeStorage();
    await storeWith().put(REF, BYTES);
    const failing = storeWith(async () => {
      await Promise.resolve();
      throw new Error("QuotaExceededError");
    });
    expect(await rejectionOf(failing.put(REF, BYTES))).toBe(
      "QuotaExceededError"
    );
    expect([...files.values()]).toEqual([BYTES]);
  });

  test("an empty file of a closed tab counts as missing", async () => {
    const { files, storeWith } = fakeStorage();
    const store = storeWith();
    files.set(mediaPath(REF).fileName, new Uint8Array());
    expect(await store.has(REF)).toBe(false);
    await store.put(REF, BYTES);
    expect(await store.has(REF)).toBe(true);
    expect(await store.get(REF)).toEqual(BYTES);
  });
});
