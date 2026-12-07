import { describe, expect, test } from "bun:test";

import {
  acceptAttribute,
  extensionOf,
  hasAllowedExtension,
  normaliseExtension,
} from "../extensions";

describe("extensionOf", () => {
  test("returns the lower-case extension", () => {
    expect(extensionOf("Familie Müller.URAHN")).toBe("urahn");
    expect(extensionOf("archive.tar.gz")).toBe("gz");
  });

  test("returns an empty string when there is none", () => {
    expect(extensionOf("README")).toBe("");
    expect(extensionOf(".gitignore")).toBe("");
    expect(extensionOf("trailing.")).toBe("");
  });
});

describe("hasAllowedExtension", () => {
  test("accepts listed extensions in any spelling", () => {
    expect(hasAllowedExtension("tree.GED", ["ged", "gdz"])).toBe(true);
    expect(hasAllowedExtension("tree.gdz", [".GED", " .gdz "])).toBe(true);
    expect(normaliseExtension(" .UrAhN ")).toBe("urahn");
  });

  test("rejects everything else", () => {
    expect(hasAllowedExtension("tree.ged.exe", ["ged"])).toBe(false);
    expect(hasAllowedExtension("ged", ["ged"])).toBe(false);
    expect(hasAllowedExtension("photo.jpg", ["urahn"])).toBe(false);
  });

  test("an empty list or a wildcard allows anything", () => {
    expect(hasAllowedExtension("whatever.bin", [])).toBe(true);
    expect(hasAllowedExtension("whatever", ["*"])).toBe(true);
  });
});

describe("acceptAttribute", () => {
  test("stays empty for extensions iOS would grey out", () => {
    expect(acceptAttribute(["urahn"])).toBe("");
    expect(acceptAttribute(["ged", "gdz"])).toBe("");
    expect(acceptAttribute(["jpg", "ged"])).toBe("");
    expect(acceptAttribute([])).toBe("");
  });

  test("filters when every extension is universally known", () => {
    expect(acceptAttribute(["pdf", ".DOCX"])).toBe(".pdf,.docx");
  });

  test("asks for pictures, video and sound as a whole kind", () => {
    expect(acceptAttribute(["JPG", ".png", "heic", "pdf"])).toBe(
      "image/*,.pdf"
    );
    expect(acceptAttribute(["mov", "mp3", "jpg"])).toBe(
      "video/*,audio/*,image/*"
    );
  });
});
