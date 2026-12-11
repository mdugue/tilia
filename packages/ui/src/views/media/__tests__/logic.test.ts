import { describe, expect, test } from "bun:test";

import {
  addPerson,
  createPlaybackCopy,
  linkMedia,
  mediaItems,
  openTreeStore,
  playbackCopyOf,
} from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

import { applyFilters, valueIs } from "../../../components/filters/model";
import type { ActiveFilter } from "../../../components/filters/model";
import { i18n, initI18n } from "../../../i18n";
import { RANK, searchEntries } from "../../../lib/search";
import type { SearchResult } from "../../../lib/search";
import { mediaFilterFields } from "../filters";
import { importFiles, readDroppedFiles } from "../import";
import {
  chunk,
  columnsFor,
  cropToPercent,
  regionFromPixels,
  regionToPixels,
  DEFAULT_REGION,
  searchMedia,
  formatBytes,
  AUTO_LOAD_LIMIT_BYTES,
  decodeTextPreview,
  describeUnsupported,
  effectiveMimeType,
  isImage,
  kindOfItem,
  playbackHintOf,
  shouldAutoLoad,
  splitSupported,
  fitRegion,
  regionDraftOf,
  shortHash,
  dragOutEntry,
} from "../logic";
import { buildMediaSearchIndex } from "../search";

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
      hevcIds: [],
      imported: 0,
      lastId: null,
      supplied: 0,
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

await initI18n("de");
const t = i18n.getFixedT("de", "media");

/** The gallery as the register shows it: searched, then filtered. */
const shown = (
  snapshot: TreeSnapshot,
  filters: readonly ActiveFilter[] = [],
  search: SearchResult | null = null
) =>
  applyFilters(
    searchMedia(snapshot, search),
    mediaFilterFields(t, snapshot.mediaLinksByMedia),
    filters
  );

describe("the media register", () => {
  test("returns everything by default, newest first", async () => {
    const { snapshot } = await seed();
    const all = shown(snapshot);
    expect(all).toHaveLength(3);
    const stamps = all.map((item) => item.createdAt);
    expect(stamps).toEqual(stamps.toSorted((a, b) => b - a));
  });

  test("filters linked and unlinked items", async () => {
    const { portrait, snapshot } = await seed();
    expect(
      shown(snapshot, valueIs("link", "linked")).map((item) => item.id)
    ).toEqual([portrait.id]);
    expect(shown(snapshot, valueIs("link", "unlinked"))).toHaveLength(2);
  });

  test("filters images and documents", async () => {
    const { snapshot, will } = await seed();
    expect(shown(snapshot, valueIs("kind", "images"))).toHaveLength(2);
    expect(
      shown(snapshot, valueIs("kind", "documents")).map((item) => item.id)
    ).toEqual([will.id]);
  });

  test("is searched by name, transcription and what a file is linked to", async () => {
    const { portrait, snapshot, will } = await seed();
    const found = (query: string, filters: ActiveFilter[] = []) => {
      const search = searchEntries(buildMediaSearchIndex(snapshot), query);
      return {
        finds: search?.finds,
        ids: shown(snapshot, filters, search).map((item) => item.id),
      };
    };

    // The tile shows the name: nothing to add under it.
    const byName = found("portrat muller");
    expect(byName.ids).toEqual([portrait.id]);
    expect(byName.finds?.get(portrait.id)?.text).toBeNull();

    const byText = found("schmiede");
    expect(byText.ids).toEqual([will.id]);
    expect(byText.finds?.get(will.id)).toMatchObject({
      rank: RANK.factWhole,
      text: { origin: "transcription" },
    });
    expect(found("schmiede", valueIs("kind", "images")).ids).toEqual([]);

    const byPerson = found("anna");
    expect(byPerson.ids).toEqual([portrait.id]);
    expect(byPerson.finds?.get(portrait.id)?.text).toMatchObject({
      origin: "linked",
      text: "Anna",
    });
  });

  test("shows a hit in the name before one in a text", async () => {
    const { snapshot, will } = await seed();
    // "Kirchenbuch S. 12.png" by its name, the will by its transcription.
    const search = searchEntries(buildMediaSearchIndex(snapshot), "s");
    const ids = shown(snapshot, [], search).map((item) => item.id);
    expect(ids).toHaveLength(2);
    expect(ids[1]).toBe(will.id);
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
    expect(fitRegion(draft, DEFAULT_REGION)).toEqual(rect);
    expect(fitRegion(regionDraftOf(DEFAULT_REGION), DEFAULT_REGION)).toEqual(
      DEFAULT_REGION
    );
  });

  test("accepts decimal commas and the full image", () => {
    expect(
      fitRegion({ height: "100", width: "100", x: "0", y: "0" }, DEFAULT_REGION)
    ).toEqual({ height: 1, width: 1, x: 0, y: 0 });
    expect(
      fitRegion(
        { height: " 10 ", width: "12,5", x: "0,5", y: "1" },
        DEFAULT_REGION
      )
    ).toEqual({ height: 0.1, width: 0.125, x: 0.005, y: 0.01 });
  });

  test("keeps the region as it was where a value is no percentage", () => {
    expect(
      fitRegion({ height: "abc", width: "", x: "-5", y: "101" }, DEFAULT_REGION)
    ).toEqual(DEFAULT_REGION);
  });

  test("cuts a region to fit the picture", () => {
    expect(
      fitRegion({ height: "50", width: "60", x: "50", y: "10" }, DEFAULT_REGION)
    ).toEqual({ height: 0.5, width: 0.5, x: 0.5, y: 0.1 });
    expect(
      fitRegion(
        { height: "50", width: "10", x: "10", y: "50.1" },
        DEFAULT_REGION
      ).height
    ).toBeCloseTo(0.499);
    expect(
      fitRegion({ height: "10", width: "0", x: "10", y: "10" }, DEFAULT_REGION)
        .width
    ).toBeCloseTo(0.001);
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
    expect(formatBytes(512, "en")).toBe("512 B");
    expect(formatBytes(1536, "en")).toBe("1.5 KB");
    expect(formatBytes(1536, "de")).toBe("1,5 KB");
    expect(formatBytes(5 * 1024 * 1024, "en")).toBe("5 MB");
    expect(formatBytes(3 * 1024 ** 4, "en")).toBe("3,072 GB");
    expect(shortHash("0123456789abcdef0123")).toBe("0123456789ab");
  });
});

describe("media kinds", () => {
  test("filters videos, audio and documents apart", async () => {
    const { context, store } = await setup();
    await importFiles(context, [
      { bytes: bytes(1), name: "Hochzeit.mov" },
      { bytes: bytes(2), name: "Interview.m4a" },
      { bytes: bytes(3), name: "Testament.pdf" },
      { bytes: bytes(4), name: "Brief.docx" },
      { bytes: bytes(5), name: "Notiz.txt" },
      { bytes: bytes(6), name: "Foto.jpg" },
    ]);
    const snapshot = await store.snapshot();
    const names = (kind: "images" | "videos" | "audio" | "documents") =>
      shown(snapshot, valueIs("kind", kind))
        .map((item) => item.originalName ?? "")
        .toSorted((a, b) => a.localeCompare(b));
    expect(names("videos")).toEqual(["Hochzeit.mov"]);
    expect(names("audio")).toEqual(["Interview.m4a"]);
    expect(names("images")).toEqual(["Foto.jpg"]);
    expect(names("documents")).toEqual([
      "Brief.docx",
      "Notiz.txt",
      "Testament.pdf",
    ]);
  });

  test("recognises items stored with a generic type by their extension", () => {
    const legacy = {
      fileExtension: "mov",
      mimeType: "application/octet-stream",
    };
    expect(effectiveMimeType(legacy)).toBe("video/quicktime");
    expect(kindOfItem(legacy)).toBe("video");
    expect(kindOfItem({ fileExtension: "jpg", mimeType: "image/jpeg" })).toBe(
      "image"
    );
    expect(
      kindOfItem({ fileExtension: "bin", mimeType: "application/octet-stream" })
    ).toBe("file");
  });

  test("loads only files up to 150 MB automatically", () => {
    expect(AUTO_LOAD_LIMIT_BYTES).toBe(150 * 1024 * 1024);
    expect(shouldAutoLoad({ byteSize: AUTO_LOAD_LIMIT_BYTES })).toBe(true);
    expect(shouldAutoLoad({ byteSize: AUTO_LOAD_LIMIT_BYTES + 1 })).toBe(false);
  });

  test("decodes the beginning of a text file", () => {
    const text = new TextEncoder().encode("Taufregister Köln");
    expect(decodeTextPreview(text)).toEqual({
      text: "Taufregister Köln",
      truncated: false,
    });
    expect(decodeTextPreview(text, 5)).toEqual({
      text: "Taufr",
      truncated: true,
    });
  });

  test("only promises Apple playback where it is known", () => {
    expect(playbackHintOf("video/quicktime", "web")).toBe("apple");
    expect(playbackHintOf("video/mp4", "web")).toBe("apple");
    expect(playbackHintOf("video/x-matroska", "web")).toBe("generic");
    expect(playbackHintOf("video/quicktime", "desktop")).toBe("generic");
    expect(playbackHintOf("audio/flac", "web")).toBe("generic");
  });
});

describe("unsupported files", () => {
  test("separates supported files from the rest", () => {
    const files = [
      { name: "IMG_0042.MOV" },
      { name: "Backup.zip" },
      { name: "Urkunde.pdf" },
      { name: "LIESMICH" },
    ];
    expect(splitSupported(files)).toEqual({
      supported: [{ name: "IMG_0042.MOV" }, { name: "Urkunde.pdf" }],
      unsupported: ["Backup.zip", "LIESMICH"],
    });
  });

  test("names the files and their types for the message", () => {
    expect(
      describeUnsupported(["Backup.ZIP", "setup.exe", "LIESMICH"])
    ).toEqual({
      names: "Backup.ZIP, setup.exe, LIESMICH",
      types: ".zip, .exe, ?",
    });
    const many = ["a.zip", "b.zip", "c.zip", "d.zip", "e.zip", "f.zip"];
    expect(describeUnsupported(many)).toEqual({
      names: "a.zip, b.zip, c.zip, d.zip, e.zip, …",
      types: ".zip",
    });
  });

  test("reads dropped files, skipping unsupported and unreadable ones", async () => {
    const folder = new File([], "Ordner.jpg");
    folder.arrayBuffer = async () =>
      await Promise.reject(new Error("is a directory"));
    const dropped = await readDroppedFiles([
      new File([bytes(1, 2)], "Clip.mov", { type: "" }),
      new File([bytes(3)], "Archiv.zip", { type: "application/zip" }),
      folder,
    ]);
    expect(dropped.unsupported).toEqual(["Archiv.zip"]);
    expect(dropped.unreadable).toBe(1);
    expect(dropped.files).toEqual([
      { bytes: bytes(1, 2), mimeType: undefined, name: "Clip.mov" },
    ]);
  });
});

const isoBox = (type: string, payload: number[]): number[] => [
  0,
  0,
  0,
  payload.length + 8,
  ...new TextEncoder().encode(type),
  ...payload,
];

/** A minimal MOV: `moov › trak › mdia › minf › stbl › stsd › <format>`. */
const movieWith = (format: string): Uint8Array => {
  const entry = isoBox(format, [0, 0, 0, 0]);
  let nested = isoBox("stsd", [0, 0, 0, 0, 0, 0, 0, 1, ...entry]);
  for (const type of ["stbl", "minf", "mdia", "trak", "moov"]) {
    nested = isoBox(type, nested);
  }
  return new Uint8Array(nested);
};

describe("playback copies", () => {
  test("reports freshly imported HEVC videos, not H.264 or duplicates", async () => {
    const { context } = await setup();
    const hevc = { bytes: movieWith("hvc1"), name: "iPhone.mov" };
    const first = await importFiles(context, [
      hevc,
      { bytes: movieWith("avc1"), name: "Kamera.mp4" },
    ]);
    expect(first.imported).toBe(2);
    expect(first.hevcIds).toHaveLength(1);
    const again = await importFiles(context, [hevc]);
    expect(again.hevcIds).toEqual([]);
  });

  test("are hidden from the gallery", async () => {
    const { context, store } = await setup();
    const { hevcIds } = await importFiles(context, [
      { bytes: movieWith("hvc1"), name: "iPhone.mov" },
    ]);
    const [mediaId = ""] = hevcIds;
    await createPlaybackCopy(
      {
        ...context,
        derivatives: {
          ...context.derivatives,
          derive: async () =>
            await Promise.resolve({
              bytes: bytes(7, 7, 7),
              mimeType: "video/mp4",
            }),
        },
      },
      mediaId
    );
    const snapshot = await store.snapshot();
    expect(snapshot.media.size).toBe(2);
    expect(shown(snapshot).map((item) => item.id)).toEqual([mediaId]);
    expect(shown(snapshot, valueIs("kind", "videos"))).toHaveLength(1);
    expect(playbackCopyOf(snapshot, mediaId)?.mimeType).toBe("video/mp4");
  });
});

describe("regions in pixels", () => {
  test("rounding never pushes a region past the edge of the picture", () => {
    const region = regionFromPixels(
      { height: 10, width: 248, x: 8, y: 0 },
      { height: 10, width: 256 }
    );
    expect(region.x + region.width).toBeLessThanOrEqual(1);
  });

  const size = { height: 200, width: 400 };

  test("a stored region maps to the pixels of the shown picture", () => {
    expect(
      regionToPixels({ height: 0.5, width: 0.25, x: 0.1, y: 0.2 }, size)
    ).toEqual({ height: 100, width: 100, x: 40, y: 40 });
  });

  test("a selection is stored as clamped, rounded fractions", () => {
    expect(
      regionFromPixels({ height: 66.6666, width: 500, x: -4, y: 40 }, size)
    ).toEqual({ height: 0.3333, width: 1, x: 0, y: 0.2 });
  });
});

describe("dragOutEntry", () => {
  test("names the dragged file like the original", () => {
    expect(
      dragOutEntry(
        {
          fileExtension: "jpg",
          mimeType: "image/jpeg",
          originalName: "Hochzeit 12:30.jpg",
          sha256: "abc",
        },
        "blob:urahn/1"
      )
    ).toBe("image/jpeg:Hochzeit 12-30.jpg:blob:urahn/1");
  });

  test("falls back to the stored name", () => {
    expect(
      dragOutEntry(
        {
          fileExtension: "pdf",
          mimeType: "",
          originalName: null,
          sha256: "abc",
        },
        "blob:urahn/2"
      )
    ).toBe("application/octet-stream:abc.pdf:blob:urahn/2");
  });
});
