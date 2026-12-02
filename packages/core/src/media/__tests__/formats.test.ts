import { describe, expect, test } from "bun:test";

import { mediaItems } from "../../schema";
import { openTreeStore } from "../../store/store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import {
  extensionOf,
  isSupportedMediaFile,
  mediaKindOf,
  mimeTypeOf,
  resolveMimeType,
  SUPPORTED_MEDIA_EXTENSIONS,
  UnsupportedFileTypeError,
} from "../formats";
import { importMedia, pruneOrphanMedia, stageMedia } from "../service";

describe("extension ↔ MIME table", () => {
  test("maps the video formats of phones and cameras", () => {
    expect(mimeTypeOf("IMG_0042.MOV")).toBe("video/quicktime");
    expect(mimeTypeOf("clip.mp4")).toBe("video/mp4");
    expect(mimeTypeOf("clip.m4v")).toBe("video/x-m4v");
    expect(mimeTypeOf("clip.webm")).toBe("video/webm");
    expect(mimeTypeOf("clip.mkv")).toBe("video/x-matroska");
    expect(mimeTypeOf("clip.avi")).toBe("video/x-msvideo");
    expect(mimeTypeOf("clip.mpg")).toBe("video/mpeg");
    expect(mimeTypeOf("clip.mpeg")).toBe("video/mpeg");
    expect(mimeTypeOf("clip.3gp")).toBe("video/3gpp");
  });

  test("maps audio, image and document formats", () => {
    expect(mimeTypeOf("interview.m4a")).toBe("audio/mp4");
    expect(mimeTypeOf("interview.opus")).toBe("audio/ogg");
    expect(mimeTypeOf("interview.flac")).toBe("audio/flac");
    expect(mimeTypeOf("photo.heif")).toBe("image/heif");
    expect(mimeTypeOf("scan.TIF")).toBe("image/tiff");
    expect(mimeTypeOf("wappen.svg")).toBe("image/svg+xml");
    expect(mimeTypeOf("notes.md")).toBe("text/markdown");
    expect(mimeTypeOf("census.csv")).toBe("text/csv");
    expect(mimeTypeOf("brief.odt")).toBe(
      "application/vnd.oasis.opendocument.text"
    );
  });

  test("falls back to a generic type for unknown or missing extensions", () => {
    expect(mimeTypeOf("archive.zip")).toBe("application/octet-stream");
    expect(mimeTypeOf("README")).toBe("application/octet-stream");
    expect(extensionOf("README")).toBe("bin");
  });

  test("lists every supported extension exactly once, without archives", () => {
    expect(new Set(SUPPORTED_MEDIA_EXTENSIONS).size).toBe(
      SUPPORTED_MEDIA_EXTENSIONS.length
    );
    for (const extension of ["mov", "mp4", "mp3", "jpg", "pdf", "docx"]) {
      expect(SUPPORTED_MEDIA_EXTENSIONS).toContain(extension);
    }
    expect(SUPPORTED_MEDIA_EXTENSIONS).not.toContain("zip");
    for (const extension of SUPPORTED_MEDIA_EXTENSIONS) {
      expect(isSupportedMediaFile(`file.${extension.toUpperCase()}`)).toBe(
        true
      );
      expect(mimeTypeOf(`file.${extension}`)).not.toBe(
        "application/octet-stream"
      );
    }
    expect(isSupportedMediaFile("backup.zip")).toBe(false);
    expect(isSupportedMediaFile("no-extension")).toBe(false);
    expect(isSupportedMediaFile("constructor")).toBe(false);
  });
});

describe("resolveMimeType", () => {
  test("replaces an empty or generic reported type by the table's", () => {
    expect(resolveMimeType("a.mov")).toBe("video/quicktime");
    expect(resolveMimeType("a.mov", "")).toBe("video/quicktime");
    expect(resolveMimeType("a.mov", null)).toBe("video/quicktime");
    expect(resolveMimeType("a.mkv", "application/octet-stream")).toBe(
      "video/x-matroska"
    );
    expect(resolveMimeType("a.mkv", "Application/Octet-Stream")).toBe(
      "video/x-matroska"
    );
  });

  test("keeps a specific reported type", () => {
    expect(resolveMimeType("a.mov", "video/mp4")).toBe("video/mp4");
    expect(resolveMimeType("unknown.xyz", "image/x-custom")).toBe(
      "image/x-custom"
    );
    expect(resolveMimeType("unknown.xyz", "")).toBe("application/octet-stream");
  });
});

describe("mediaKindOf", () => {
  test("sorts MIME types into preview kinds", () => {
    expect(mediaKindOf("image/jpeg")).toBe("image");
    expect(mediaKindOf("image/svg+xml")).toBe("image");
    expect(mediaKindOf("video/quicktime")).toBe("video");
    expect(mediaKindOf("VIDEO/MP4")).toBe("video");
    expect(mediaKindOf("audio/mpeg")).toBe("audio");
    expect(mediaKindOf("application/pdf")).toBe("pdf");
    expect(mediaKindOf("text/plain")).toBe("text");
    expect(mediaKindOf("text/csv")).toBe("text");
    expect(mediaKindOf("application/rtf")).toBe("file");
    expect(mediaKindOf("application/msword")).toBe("file");
    expect(mediaKindOf("application/octet-stream")).toBe("file");
    expect(mediaKindOf("")).toBe("file");
  });
});

describe("UnsupportedFileTypeError", () => {
  test("names the rejected files", () => {
    const error = new UnsupportedFileTypeError(["a.zip", "b.exe"], ["jpg"]);
    expect(error).toBeInstanceOf(Error);
    expect(error.fileNames).toEqual(["a.zip", "b.exe"]);
    expect(error.message).toBe(
      "Unsupported file type: a.zip, b.exe (expected jpg)"
    );
  });
});

const setup = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const seen: string[] = [];
  const services = {
    derivatives: {
      thumbnail: async (_bytes: Uint8Array, mimeType: string) => {
        seen.push(mimeType);
        return await Promise.resolve(
          mimeType.startsWith("video/")
            ? {
                dataUrl: "data:image/webp;base64,AA==",
                height: 1080,
                width: 1920,
              }
            : null
        );
      },
    },
    files: createMemoryMediaStore(),
    store,
  };
  return { seen, services, store };
};

describe("importMedia", () => {
  test("stores a .mov as video/quicktime when the browser reports nothing", async () => {
    const { seen, services, store } = await setup();
    const { mediaId } = await importMedia(services, {
      bytes: new Uint8Array([1, 2, 3]),
      mimeType: "",
      name: "Hochzeit 1998.MOV",
    });
    const [item] = await store.db.select().from(mediaItems);
    expect(item).toMatchObject({
      fileExtension: "mov",
      height: 1080,
      id: mediaId,
      mimeType: "video/quicktime",
      thumbnailDataUrl: "data:image/webp;base64,AA==",
      title: "Hochzeit 1998",
      width: 1920,
    });
    expect(seen).toEqual(["video/quicktime"]);
  });

  test("ignores application/octet-stream but keeps a specific type", async () => {
    const { services, store } = await setup();
    await importMedia(services, {
      bytes: new Uint8Array([1]),
      mimeType: "application/octet-stream",
      name: "interview.m4a",
    });
    await importMedia(services, {
      bytes: new Uint8Array([2]),
      mimeType: "audio/x-m4a",
      name: "second.m4a",
    });
    const items = await store.db.select().from(mediaItems);
    expect(
      items.map((item) => item.mimeType).toSorted((a, b) => a.localeCompare(b))
    ).toEqual(["audio/mp4", "audio/x-m4a"]);
  });
});

describe("stageMedia", () => {
  const PICTURE = {
    bytes: new Uint8Array([7, 7, 7]),
    mimeType: "image/png",
    name: "taufe.png",
  };

  test("keeps the bytes and leaves the row to whoever stores it", async () => {
    const { services, store } = await setup();
    const staged = await stageMedia(services, PICTURE);
    expect(staged.deduplicated).toBe(false);
    expect(await store.db.select().from(mediaItems)).toEqual([]);
    expect(await services.files.list()).toHaveLength(1);
  });

  test("bytes whose row was never written are dropped again", async () => {
    const { services } = await setup();
    await importMedia(services, { ...PICTURE, bytes: new Uint8Array([1]) });
    await stageMedia(services, PICTURE);
    expect(await pruneOrphanMedia(services)).toBe(1);
    expect(await services.files.list()).toHaveLength(1);
  });

  test("only the named files are looked at when a draft is dropped", async () => {
    const { services } = await setup();
    const kept = await importMedia(services, PICTURE);
    await stageMedia(services, { ...PICTURE, bytes: new Uint8Array([1]) });
    const stored = await services.files.list();
    const stray = stored.find((ref) => ref.sha256 !== kept.sha256);
    // The stored file is named too, and stays; the stray one is not named.
    expect(
      await pruneOrphanMedia(services, [
        { extension: "png", sha256: kept.sha256 },
      ])
    ).toBe(0);
    expect(await services.files.list()).toHaveLength(2);
    expect(await pruneOrphanMedia(services, stray ? [stray] : [])).toBe(1);
    expect(await services.files.list()).toHaveLength(1);
  });

  test("takes an item of a draft for the same bytes", async () => {
    const { services } = await setup();
    const staged = await stageMedia(services, PICTURE, () => "in-draft");
    expect(staged).toMatchObject({ deduplicated: true, mediaId: "in-draft" });
    expect(await services.files.list()).toEqual([]);
  });
});
