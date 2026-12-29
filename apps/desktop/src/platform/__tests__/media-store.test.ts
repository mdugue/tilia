import { describe, expect, test } from "bun:test";

import { createMediaStore } from "../media-store";
import { createFakeFs } from "./fakes";

const PROJECT = "/docs/Meier.urahn";
const SHA_A = "a1".repeat(32);
const SHA_B = "b2".repeat(32);

const setup = async () => {
  const fs = createFakeFs();
  await fs.mkdir(PROJECT, { recursive: true });
  return { fs, store: createMediaStore(fs, "/", PROJECT) };
};

describe("media store", () => {
  test("put creates the prefix directory and stores the bytes", async () => {
    const { fs, store } = await setup();
    const ref = { extension: "jpg", sha256: SHA_A };
    const bytes = new Uint8Array([1, 2, 3]);

    expect(await store.has(ref)).toBe(false);
    expect(await store.get(ref)).toBeNull();
    await store.put(ref, bytes);

    expect([...fs.files.keys()]).toEqual([`${PROJECT}/media/a1/${SHA_A}.jpg`]);
    expect(await store.has(ref)).toBe(true);
    expect(await store.get(ref)).toEqual(bytes);
  });

  test("list returns only content-addressed files", async () => {
    const { fs, store } = await setup();
    expect(await store.list()).toEqual([]);

    await store.put({ extension: "jpg", sha256: SHA_A }, new Uint8Array([1]));
    await store.put({ extension: "pdf", sha256: SHA_B }, new Uint8Array([2]));
    await fs.writeFile(`${PROJECT}/media/.DS_Store`, new Uint8Array());
    await fs.writeFile(`${PROJECT}/media/a1/notes.txt`, new Uint8Array());
    // A hash filed under the wrong prefix is not part of the store.
    await fs.writeFile(`${PROJECT}/media/a1/${SHA_B}.pdf`, new Uint8Array());

    const listed = await store.list();
    expect(listed.toSorted((a, b) => a.sha256.localeCompare(b.sha256))).toEqual(
      [
        { extension: "jpg", sha256: SHA_A },
        { extension: "pdf", sha256: SHA_B },
      ]
    );
  });

  test("the same file asked for twice at once is stored", async () => {
    const { fs, store } = await setup();
    const ref = { extension: "jpg", sha256: SHA_A };
    const bytes = new Uint8Array([1, 2, 3]);
    // Two persons of a demo family share a portrait.
    await Promise.all([store.put(ref, bytes), store.put(ref, bytes)]);
    expect([...fs.files.keys()]).toEqual([`${PROJECT}/media/a1/${SHA_A}.jpg`]);

    await store.delete(ref);
    await store.put(ref, bytes);
    expect(await store.get(ref)).toEqual(bytes);
  });

  test("a write that fails leaves no file behind", async () => {
    const { fs, store } = await setup();
    const ref = { extension: "jpg", sha256: SHA_A };
    const { writeFile } = fs;
    fs.writeFile = async (path, data) => {
      await writeFile(path, data.subarray(0, 1));
      throw new Error("No space left on device");
    };
    let message = "";
    try {
      await store.put(ref, new Uint8Array([1, 2, 3]));
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    expect(message).toBe("No space left on device");
    expect(await store.has(ref)).toBe(false);
  });

  test("a second write that fails leaves the stored file alone", async () => {
    const { fs, store } = await setup();
    const ref = { extension: "jpg", sha256: SHA_A };
    const bytes = new Uint8Array([1, 2, 3]);
    await store.put(ref, bytes);
    const { writeFile } = fs;
    fs.writeFile = async (path, data) => {
      await writeFile(path, data.subarray(0, 1));
      throw new Error("No space left on device");
    };
    await expect(store.put(ref, bytes)).rejects.toThrow("No space left");
    expect(await store.get(ref)).toEqual(bytes);
  });

  test("half a file the app did not live to finish counts as missing", async () => {
    const { fs, store } = await setup();
    const ref = { extension: "jpg", sha256: SHA_A };
    const { remove, writeFile } = fs;
    fs.writeFile = async (path, data) => {
      await writeFile(path, data.subarray(0, 1));
      throw new Error("The app is gone.");
    };
    fs.remove = async () => {
      await Promise.resolve();
      throw new Error("The app is gone.");
    };
    await expect(store.put(ref, new Uint8Array([1, 2, 3]))).rejects.toThrow();
    expect(await store.has(ref)).toBe(false);
    expect(await store.list()).toEqual([]);

    Object.assign(fs, { remove, writeFile });
    await store.put(ref, new Uint8Array([1, 2, 3]));
    expect(
      [...fs.files.keys()].filter((path) => path.includes(SHA_A))
    ).toHaveLength(1);
  });

  test("delete removes the file and tolerates a missing one", async () => {
    const { store } = await setup();
    const ref = { extension: "png", sha256: SHA_A };
    await store.put(ref, new Uint8Array([9]));
    await store.delete(ref);
    await store.delete(ref);
    expect(await store.has(ref)).toBe(false);
  });
});
