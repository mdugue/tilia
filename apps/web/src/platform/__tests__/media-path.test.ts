import { describe, expect, test } from "bun:test";

import {
  isShardDirectory,
  mediaPath,
  parseMediaFileName,
  projectDatabaseFile,
  projectMediaSegments,
} from "../media-path";
import { createMemoryMediaStore } from "../media-store";

const SHA = `3f${"a1".repeat(31)}`;

describe("mediaPath", () => {
  test("shards by the first two hex digits", () => {
    expect(mediaPath({ extension: "jpg", sha256: SHA })).toEqual({
      directory: "3f",
      fileName: `${SHA}.jpg`,
    });
  });

  test("normalises case and a leading dot", () => {
    expect(mediaPath({ extension: ".JPG", sha256: SHA.toUpperCase() })).toEqual(
      { directory: "3f", fileName: `${SHA}.jpg` }
    );
  });

  test("rejects anything that could leave the media directory", () => {
    expect(() => mediaPath({ extension: "jpg", sha256: "../etc" })).toThrow(
      "Invalid media hash"
    );
    expect(() => mediaPath({ extension: "jpg", sha256: SHA.slice(1) })).toThrow(
      "Invalid media hash"
    );
    expect(() => mediaPath({ extension: "j/pg", sha256: SHA })).toThrow(
      "Invalid media extension"
    );
    expect(() => mediaPath({ extension: "", sha256: SHA })).toThrow(
      "Invalid media extension"
    );
  });
});

describe("parseMediaFileName", () => {
  test("is the inverse of mediaPath", () => {
    const ref = { extension: "png", sha256: SHA };
    const { directory, fileName } = mediaPath(ref);
    expect(parseMediaFileName(directory, fileName)).toEqual(ref);
  });

  test("ignores foreign files and misplaced hashes", () => {
    expect(parseMediaFileName("3f", ".DS_Store")).toBeNull();
    expect(parseMediaFileName("3f", SHA)).toBeNull();
    expect(parseMediaFileName("00", `${SHA}.png`)).toBeNull();
    expect(parseMediaFileName("thumbs", `${SHA}.png`)).toBeNull();
  });

  test("recognises shard directories", () => {
    expect(isShardDirectory("0a")).toBe(true);
    expect(isShardDirectory("0A")).toBe(false);
    expect(isShardDirectory("abc")).toBe(false);
  });
});

describe("project locations", () => {
  test("each project has its own database file and media directory", () => {
    expect(projectDatabaseFile("p1")).toBe("/projects/p1/tree.sqlite");
    expect(projectMediaSegments("p1")).toEqual(["projects", "p1", "media"]);
  });
});

describe("createMemoryMediaStore", () => {
  test("round-trips, lists and deletes", async () => {
    const store = createMemoryMediaStore();
    const ref = { extension: "JPG", sha256: SHA };
    const bytes = new Uint8Array([1, 2, 3]);
    expect(await store.has(ref)).toBe(false);
    expect(await store.get(ref)).toBeNull();
    await store.put(ref, bytes);
    bytes[0] = 9;
    expect(await store.get(ref)).toEqual(new Uint8Array([1, 2, 3]));
    expect(await store.list()).toEqual([{ extension: "jpg", sha256: SHA }]);
    await store.delete(ref);
    expect(await store.list()).toEqual([]);
  });
});
