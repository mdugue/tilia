import { describe, expect, test } from "bun:test";

import { exportTiliaArchive, readTiliaArchive } from "../../archive/tilia";
import { exportGedcom, exportGedzip } from "../../gedcom/index.ts";
import type { MediaDerivativeAdapter } from "../../ports";
import { mediaItems } from "../../schema";
import { addPerson, deleteMedia, linkMedia } from "../../store/commands";
import { openTreeStore } from "../../store/store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import {
  createPlaybackCopy,
  isDerivative,
  originalMedia,
  playbackCopyOf,
  readPlaybackOptions,
} from "../playback";
import { importMedia } from "../service";

const HEVC = new Uint8Array([1, 2, 3, 4]);
const CONVERTED = new Uint8Array([9, 8, 7]);

interface FakeOptions {
  result?: "converted" | "unavailable";
  poster?: boolean;
}

const setup = async (fake: FakeOptions = {}) => {
  const adapter = createBunSqliteTestAdapter();
  const store = await openTreeStore(adapter);
  const files = createMemoryMediaStore();
  const calls: { kind: string; mimeType: string; progress: boolean }[] = [];
  const derivatives: MediaDerivativeAdapter = {
    derive: async (_bytes, mimeType, operation) => {
      const { onProgress } = readPlaybackOptions(operation.options);
      calls.push({
        kind: operation.kind,
        mimeType,
        progress: onProgress !== undefined,
      });
      onProgress?.(0.5);
      return await Promise.resolve(
        fake.result === "unavailable"
          ? null
          : { bytes: CONVERTED, mimeType: "video/mp4" }
      );
    },
    // Like Chromium without HEVC: only the converted MP4 yields a poster.
    thumbnail: async (_bytes, mimeType) =>
      await Promise.resolve(
        fake.poster && mimeType === "video/mp4"
          ? {
              dataUrl: "data:image/webp;base64,AA==",
              height: 1080,
              width: 1920,
            }
          : null
      ),
  };
  const services = { derivatives, files, store };
  const { mediaId } = await importMedia(services, {
    bytes: HEVC,
    name: "Hochzeit 1998.mov",
  });
  return { adapter, calls, files, mediaId, services, store };
};

describe("createPlaybackCopy", () => {
  test("stores the converted file as a derivative of the original", async () => {
    const { calls, files, mediaId, services, store } = await setup();
    const progress: number[] = [];
    const result = await createPlaybackCopy(services, mediaId, {
      onProgress: (fraction) => {
        progress.push(fraction);
      },
    });
    expect(result.status).toBe("created");
    expect(calls).toEqual([
      { kind: "playback", mimeType: "video/quicktime", progress: true },
    ]);
    expect(progress).toEqual([0.5]);

    const snapshot = await store.snapshot();
    const copy = playbackCopyOf(snapshot, mediaId);
    expect(copy).toMatchObject({
      byteSize: 3,
      derivativeKind: "playback",
      derivedFromId: mediaId,
      fileExtension: "mp4",
      mimeType: "video/mp4",
      originalName: "Hochzeit 1998.playback.mp4",
    });
    expect(result).toEqual({ mediaId: copy?.id ?? "", status: "created" });
    expect(playbackCopyOf(snapshot, copy?.id ?? "")).toBeNull();
    // The original is untouched and both files are in the store.
    const original = snapshot.media.get(mediaId);
    expect(original).toMatchObject({
      byteSize: 4,
      fileExtension: "mov",
      mimeType: "video/quicktime",
    });
    expect(
      await files.get({ extension: "mov", sha256: original?.sha256 ?? "" })
    ).toEqual(HEVC);
    expect(
      await files.get({ extension: "mp4", sha256: copy?.sha256 ?? "" })
    ).toEqual(CONVERTED);
  });

  test("reuses an existing copy instead of converting again", async () => {
    const { calls, mediaId, services } = await setup();
    const first = await createPlaybackCopy(services, mediaId);
    const second = await createPlaybackCopy(services, mediaId);
    expect(second).toEqual({
      mediaId: first.status === "created" ? first.mediaId : "",
      status: "existing",
    });
    expect(calls).toHaveLength(1);
  });

  test("gives the original the poster it could not get at import", async () => {
    const { mediaId, services, store } = await setup({ poster: true });
    const before = await store.snapshot();
    expect(before.media.get(mediaId)?.thumbnailDataUrl).toBeNull();
    await createPlaybackCopy(services, mediaId);
    const after = await store.snapshot();
    expect(after.media.get(mediaId)).toMatchObject({
      height: 1080,
      thumbnailDataUrl: "data:image/webp;base64,AA==",
      width: 1920,
    });
  });

  test("reports when no converter is available", async () => {
    const { mediaId, services, store } = await setup({ result: "unavailable" });
    expect(await createPlaybackCopy(services, mediaId)).toEqual({
      status: "unavailable",
    });
    const withoutDerive = {
      ...services,
      derivatives: { thumbnail: services.derivatives.thumbnail },
    };
    expect(await createPlaybackCopy(withoutDerive, mediaId)).toEqual({
      status: "unavailable",
    });
    const { media } = await store.snapshot();
    expect(media.size).toBe(1);
  });

  test("stores nothing after a cancel and reports missing originals", async () => {
    const { mediaId, services, store } = await setup();
    const controller = new AbortController();
    controller.abort();
    expect(
      await createPlaybackCopy(services, mediaId, { signal: controller.signal })
    ).toEqual({ status: "cancelled" });
    const { media } = await store.snapshot();
    expect(media.size).toBe(1);
    expect(await createPlaybackCopy(services, "nope")).toEqual({
      status: "missing",
    });
  });
});

describe("derivatives in the catalogue", () => {
  test("are told apart from originals", async () => {
    const { mediaId, services, store } = await setup();
    await createPlaybackCopy(services, mediaId);
    const snapshot = await store.snapshot();
    expect(snapshot.media.size).toBe(2);
    const originals = originalMedia(snapshot.media.values());
    expect(originals.map((item) => item.id)).toEqual([mediaId]);
    expect(isDerivative(originals[0] ?? { derivedFromId: "x" })).toBe(false);
  });

  test("are deleted together with their original, and come back on undo", async () => {
    const { mediaId, services, store } = await setup();
    await createPlaybackCopy(services, mediaId);
    await store.write((tx) => {
      deleteMedia(tx, mediaId);
    });
    const { media } = await store.snapshot();
    expect(media.size).toBe(0);
    const rows = await store.db.select().from(mediaItems);
    expect(rows.every((row) => row.deletedAt !== null)).toBe(true);
  });

  test("stay out of GEDCOM and GEDZIP but travel in .tilia archives", async () => {
    const { adapter, files, mediaId, services, store } = await setup();
    await store.write((tx) => {
      const person = addPerson(tx, { name: { given: "Anna" } });
      linkMedia(tx, mediaId, { id: person, kind: "person" });
    });
    await createPlaybackCopy(services, mediaId);
    const snapshot = await store.snapshot();

    const gedcom = new TextDecoder().decode(
      exportGedcom(snapshot, { version: "7.0" }).bytes
    );
    expect(gedcom.match(/^0 @[^@]+@ OBJE/gmu)).toHaveLength(1);
    expect(gedcom).not.toContain("playback");

    const { unzipSync } = await import("fflate");
    const gedzip = unzipSync(await exportGedzip({ files, snapshot }));
    const mediaEntries = Object.keys(gedzip).filter(
      (path) => path !== "gedcom.ged"
    );
    expect(mediaEntries).toHaveLength(1);
    expect(mediaEntries[0]).toEndWith(".mov");

    const archive = await exportTiliaArchive({
      db: adapter,
      media: files,
      name: "Test",
    });
    const contents = await readTiliaArchive(archive);
    expect(
      contents.media
        .map((entry) => entry.ref.extension)
        .toSorted((a, b) => a.localeCompare(b))
    ).toEqual(["mov", "mp4"]);
  });
});
