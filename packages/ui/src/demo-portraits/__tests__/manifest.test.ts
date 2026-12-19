import { describe, expect, test } from "bun:test";
import { readdir, readFile, stat } from "node:fs/promises";

import { PORTRAIT_AGE_GROUPS } from "@urahn/core";

import { DEMO_PORTRAIT_SIZE, DEMO_PORTRAITS } from "../manifest";
import { demoPortraitProvider } from "../provider";

const FOLDER = new URL("../", import.meta.url);
const MAX_FILE_BYTES = 24_000;
const MAX_TOTAL_BYTES = 1_100_000;
const JPEG_START_OF_FRAME = 0xc0;
const LAST_PHOTO_YEAR = 1961;

const imageNames = async (): Promise<string[]> => {
  const files = await readdir(new URL("images/", FOLDER));
  return files.filter((file) => file.endsWith(".jpg")).toSorted();
};

/** Width and height from the baseline frame header of a JPEG. */
const jpegSize = (bytes: Uint8Array): { width: number; height: number } => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;
  while (offset < bytes.length) {
    const marker = view.getUint8(offset + 1);
    if (marker === JPEG_START_OF_FRAME) {
      return {
        height: view.getUint16(offset + 5),
        width: view.getUint16(offset + 7),
      };
    }
    offset += 2 + view.getUint16(offset + 2);
  }
  throw new Error("No frame header in the JPEG");
};

describe("demo portraits", () => {
  test("have one manifest entry per image file", async () => {
    const listed = DEMO_PORTRAITS.map((portrait) => `${portrait.name}.jpg`);
    expect(listed.toSorted()).toEqual(await imageNames());
    expect(new Set(listed).size).toBe(listed.length);
  });

  test("are small square JPEG files", async () => {
    let total = 0;
    for (const name of await imageNames()) {
      const url = new URL(`images/${name}`, FOLDER);
      const { size } = await stat(url);
      total += size;
      expect(size).toBeLessThan(MAX_FILE_BYTES);
      expect(jpegSize(await readFile(url))).toEqual({
        height: DEMO_PORTRAIT_SIZE,
        width: DEMO_PORTRAIT_SIZE,
      });
    }
    expect(total).toBeLessThan(MAX_TOTAL_BYTES);
  });

  test("are all credited with source and licence", async () => {
    const credits = await readFile(new URL("CREDITS.md", FOLDER), "utf-8");
    const rows = credits.split("\n").filter((line) => line.startsWith("| `"));
    expect(rows).toHaveLength(DEMO_PORTRAITS.length);
    for (const portrait of DEMO_PORTRAITS) {
      const row = rows.find((line) =>
        line.startsWith(`| \`${portrait.name}.jpg\` |`)
      );
      expect(row).toContain("https://");
      expect(row).toMatch(/\| (?:CC0 1\.0|Public domain) \|$/u);
      expect(portrait.credit.length).toBeGreaterThan(10);
    }
  });

  test("describe a plausible span of years", () => {
    for (const portrait of DEMO_PORTRAITS) {
      expect(PORTRAIT_AGE_GROUPS).toContain(portrait.ageGroup);
      expect(portrait.fromYear).toBeLessThan(portrait.toYear);
      expect(portrait.fromYear).toBeGreaterThanOrEqual(1600);
    }
  });

  // A free licence says nothing about the right of a living person to their
  // own image, so the present is drawn, not photographed.
  test("show nobody who could still be alive", () => {
    for (const portrait of DEMO_PORTRAITS) {
      expect(portrait.toYear).toBeLessThanOrEqual(LAST_PHOTO_YEAR);
    }
  });

  test("offer adults of both sexes for every year from 1620 to 1961", () => {
    for (const sex of ["F", "M"] as const) {
      for (let year = 1620; year <= LAST_PHOTO_YEAR; year += 1) {
        const fitting = DEMO_PORTRAITS.filter(
          (portrait) =>
            portrait.sex === sex &&
            portrait.ageGroup === "adult" &&
            year >= portrait.fromYear &&
            year <= portrait.toYear
        );
        expect({ count: fitting.length > 0, sex, year }).toEqual({
          count: true,
          sex,
          year,
        });
      }
    }
  });

  test("are loaded through the provider", async () => {
    const provider = demoPortraitProvider();
    expect(provider.list).toHaveLength(DEMO_PORTRAITS.length);
    const [first] = provider.list;
    if (!first) {
      throw new Error("The demo has no portraits");
    }
    const bytes = await provider.load(first);
    expect([bytes[0], bytes[1]]).toEqual([0xff, 0xd8]);
    await expect(
      provider.load({ ...first, id: "missing.jpg" })
    ).rejects.toThrow("Unknown demo portrait");
  });
});
