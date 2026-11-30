import { describe, expect, test } from "bun:test";

import { addPerson, linkMedia, mediaItems, openTreeStore } from "@tilia/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@tilia/core/testing";

import { importFiles } from "../import";
import {
  chunk,
  columnsFor,
  cropToPercent,
  DEFAULT_REGION,
  EMPTY_MEDIA_FILTER,
  filterMedia,
  formatBytes,
  isImage,
  mediaKindOf,
  parseRegion,
  regionDraftOf,
  shortHash,
} from "../logic";

const bytes = (...values: number[]) => new Uint8Array(values);

const setup = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const media = createMemoryMediaStore();
  const context = {
    derivatives: {
      thumbnail: async (_bytes: Uint8Array, mimeType: string) =>
        await Promise.resolve(
          mimeType.startsWith("image/")
            ? { dataUrl: "data:image/webp;base64,AA==", height: 30, width: 40 }
            : null
        ),
    },
    files: media,
    store,
  };
  return { context, media, store };
};

const seed = async () => {
  const { context, store } = await setup();
  await importFiles(context, [
    { bytes: bytes(1), name: "Porträt Müller.jpg" },
    { bytes: bytes(2), name: "Kirchenbuch S. 12.png" },
    { bytes: bytes(3), name: "Testament.pdf" },
  ]);
  const before = await store.snapshot();
  const portrait = [...before.media.values()].find((item) =>
    item.originalName?.startsWith("Porträt")
  );
  const will = [...before.media.values()].find(
    (item) => item.fileExtension === "pdf"
  );
  if (!(portrait && will)) {
    throw new Error("seed failed");
  }
  await store.write((tx) => {
    const person = addPerson(tx, { name: { given: "Anna" } });
    linkMedia(tx, portrait.id, { id: person, kind: "person" });
    tx.update(mediaItems, will.id, {
      transcription: "Ich vermache meinem Sohne die Schmiede.",
    });
  });
  return { portrait, snapshot: await store.snapshot(), will };
};

describe("importFiles", () => {
  test("stores new files and reports duplicates instead of copying", async () => {
    const { context, media, store } = await setup();
    const first = await importFiles(context, [
      { bytes: bytes(1, 2, 3), name: "Taufe 1758.jpg" },
      { bytes: bytes(4, 5, 6), name: "Brief.pdf" },
      { bytes: bytes(1, 2, 3), name: "Kopie.jpg" },
    ]);
    expect(first).toMatchObject({ duplicates: 1, failed: 0, imported: 2 });
    const snapshot = await store.snapshot();
    expect(snapshot.media.size).toBe(2);
    expect(first.lastId).not.toBeNull();
    expect(snapshot.media.get(first.lastId ?? "")?.originalName).toBe(
      "Brief.pdf"
    );
    expect(await media.list()).toHaveLength(2);

    const again = await importFiles(context, [
      { bytes: bytes(4, 5, 6), name: "Brief (2).pdf" },
    ]);
    expect(again).toEqual({
      duplicates: 1,
      failed: 0,
      imported: 0,
      lastId: null,
    });
    const after = await store.snapshot();
    expect(after.media.size).toBe(2);
  });

  test("keeps going when one file fails", async () => {
    const { context, media } = await setup();
    const { put } = media;
    media.put = async (ref, data) => {
      if (ref.extension === "bad") {
        throw new Error("disk full");
      }
      await put(ref, data);
    };
    const summary = await importFiles(context, [
      { bytes: bytes(9), name: "kaputt.bad" },
      { bytes: bytes(8), name: "gut.png" },
    ]);
    expect(summary).toMatchObject({ duplicates: 0, failed: 1, imported: 1 });
  });
});

describe("filterMedia", () => {
  test("returns everything by default, newest first", async () => {
    const { snapshot } = await seed();
    const all = filterMedia(snapshot, EMPTY_MEDIA_FILTER);
    expect(all).toHaveLength(3);
    const stamps = all.map((item) => item.createdAt);
    expect(stamps).toEqual(stamps.toSorted((a, b) => b - a));
  });

  test("filters linked and unlinked items", async () => {
    const { portrait, snapshot } = await seed();
    expect(
      filterMedia(snapshot, { ...EMPTY_MEDIA_FILTER, link: "linked" }).map(
        (item) => item.id
      )
    ).toEqual([portrait.id]);
    expect(
      filterMedia(snapshot, { ...EMPTY_MEDIA_FILTER, link: "unlinked" })
    ).toHaveLength(2);
  });

  test("filters images and documents", async () => {
    const { snapshot, will } = await seed();
    expect(
      filterMedia(snapshot, { ...EMPTY_MEDIA_FILTER, kind: "images" })
    ).toHaveLength(2);
    expect(
      filterMedia(snapshot, { ...EMPTY_MEDIA_FILTER, kind: "documents" }).map(
        (item) => item.id
      )
    ).toEqual([will.id]);
  });

  test("searches titles and transcriptions without diacritics", async () => {
    const { portrait, snapshot, will } = await seed();
    expect(
      filterMedia(snapshot, {
        ...EMPTY_MEDIA_FILTER,
        query: "portrat muller",
      })[0]?.id
    ).toBe(portrait.id);
    expect(
      filterMedia(snapshot, { ...EMPTY_MEDIA_FILTER, query: "schmiede" })[0]?.id
    ).toBe(will.id);
    expect(
      filterMedia(snapshot, {
        kind: "images",
        link: "all",
        query: "schmiede",
      })
    ).toEqual([]);
  });
});

describe("regions", () => {
  test("converts stored fractions to percent", () => {
    expect(
      cropToPercent({ height: 0.5, width: 0.25, x: 0.1, y: 0.333 })
    ).toEqual({ height: 50, width: 25, x: 10, y: 33.3 });
  });

  test("clamps regions that reach outside the image", () => {
    expect(cropToPercent({ height: 2, width: 0.8, x: 0.5, y: -1 })).toEqual({
      height: 100,
      width: 50,
      x: 50,
      y: 0,
    });
  });

  test("round-trips a region through the percent editor", () => {
    const rect = { height: 0.2, width: 0.305, x: 0.125, y: 0.4 };
    const draft = regionDraftOf(rect);
    expect(draft).toEqual({ height: "20", width: "30.5", x: "12.5", y: "40" });
    expect(parseRegion(draft)).toEqual({ ok: true, rect });
    expect(parseRegion(regionDraftOf(DEFAULT_REGION))).toEqual({
      ok: true,
      rect: DEFAULT_REGION,
    });
  });

  test("accepts decimal commas and the full image", () => {
    expect(
      parseRegion({ height: "100", width: "100", x: "0", y: "0" })
    ).toEqual({ ok: true, rect: { height: 1, width: 1, x: 0, y: 0 } });
    expect(
      parseRegion({ height: " 10 ", width: "12,5", x: "0,5", y: "1" })
    ).toEqual({
      ok: true,
      rect: { height: 0.1, width: 0.125, x: 0.005, y: 0.01 },
    });
  });

  test("names every invalid field", () => {
    expect(
      parseRegion({ height: "abc", width: "", x: "-5", y: "101" })
    ).toEqual({ invalid: ["x", "y", "width", "height"], ok: false });
    expect(parseRegion({ height: "10", width: "0", x: "10", y: "10" })).toEqual(
      {
        invalid: ["width"],
        ok: false,
      }
    );
  });

  test("rejects regions that leave the image", () => {
    expect(
      parseRegion({ height: "50", width: "60", x: "50", y: "10" })
    ).toEqual({ invalid: ["width"], ok: false });
    expect(
      parseRegion({ height: "50", width: "10", x: "10", y: "50.1" })
    ).toEqual({ invalid: ["height"], ok: false });
  });
});

describe("gallery helpers", () => {
  test("chunks items into rows", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 3)).toEqual([]);
    expect(chunk([1, 2], 0)).toEqual([[1], [2]]);
  });

  test("never shows fewer than two columns", () => {
    expect(columnsFor(0, 150)).toBe(2);
    expect(columnsFor(343, 150)).toBe(2);
    expect(columnsFor(460, 150)).toBe(3);
    expect(columnsFor(1200, 150)).toBe(8);
  });

  test("classifies and formats files", () => {
    expect(isImage("image/jpeg")).toBe(true);
    expect(isImage("application/pdf")).toBe(false);
    expect(mediaKindOf("image/png")).toBe("image");
    expect(mediaKindOf("application/pdf")).toBe("text");
    expect(mediaKindOf("audio/mpeg")).toBe("audio");
    expect(mediaKindOf("application/octet-stream")).toBe("file");
    expect(formatBytes(512, "en")).toBe("512 B");
    expect(formatBytes(1536, "en")).toBe("1.5 KB");
    expect(formatBytes(1536, "de")).toBe("1,5 KB");
    expect(formatBytes(5 * 1024 * 1024, "en")).toBe("5 MB");
    expect(formatBytes(3 * 1024 ** 4, "en")).toBe("3,072 GB");
    expect(shortHash("0123456789abcdef0123")).toBe("0123456789ab");
  });
});
