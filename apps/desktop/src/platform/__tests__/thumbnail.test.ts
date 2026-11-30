import { describe, expect, test } from "bun:test";

import {
  computeThumbnailGeometry,
  createThumbnail,
  thumbnailEncodings,
} from "../thumbnail";

describe("thumbnail geometry", () => {
  test("scales the longer edge down to 256px", () => {
    expect(computeThumbnailGeometry(4000, 3000)).toEqual({
      height: 192,
      sourceHeight: 3000,
      sourceWidth: 4000,
      sourceX: 0,
      sourceY: 0,
      width: 256,
    });
    expect(computeThumbnailGeometry(1000, 2000)).toMatchObject({
      height: 256,
      width: 128,
    });
  });

  test("never scales small images up", () => {
    expect(computeThumbnailGeometry(100, 50)).toMatchObject({
      height: 50,
      width: 100,
    });
  });

  test("applies the crop rectangle given as fractions", () => {
    const crop = { height: 0.5, width: 0.25, x: 0.5, y: 0.25 };
    expect(computeThumbnailGeometry(2000, 1000, crop)).toEqual({
      height: 256,
      sourceHeight: 500,
      sourceWidth: 500,
      sourceX: 1000,
      sourceY: 250,
      width: 256,
    });
  });

  test("clamps crops that leave the image", () => {
    const crop = { height: 2, width: 2, x: 0.9, y: -1 };
    expect(computeThumbnailGeometry(1000, 1000, crop)).toMatchObject({
      sourceHeight: 1000,
      sourceWidth: 100,
      sourceX: 900,
      sourceY: 0,
    });
    const empty = { height: 0, width: 0, x: 1, y: 1 };
    expect(computeThumbnailGeometry(10, 10, empty)).toMatchObject({
      height: 1,
      sourceHeight: 1,
      sourceWidth: 1,
      sourceX: 9,
      sourceY: 9,
      width: 1,
    });
  });
});

describe("thumbnail encoding", () => {
  test("prefers WebP, then JPEG for photos and PNG otherwise", () => {
    expect(thumbnailEncodings("image/jpeg").map(({ type }) => type)).toEqual([
      "image/webp",
      "image/jpeg",
    ]);
    expect(thumbnailEncodings("image/png").map(({ type }) => type)).toEqual([
      "image/webp",
      "image/png",
    ]);
  });

  test("returns null for non-images without touching browser APIs", async () => {
    const result = await createThumbnail(
      new Uint8Array([1]),
      "application/pdf"
    );
    expect(result).toBeNull();
  });
});
