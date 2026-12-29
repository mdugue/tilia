import { describe, expect, test } from "bun:test";

import {
  baseName,
  extensionOf,
  isProjectFolderName,
  joinPath,
  mediaPathSegments,
  parentPath,
  parseMediaFileName,
  projectNameFromFolder,
  sanitizeProjectName,
  uniqueProjectFolderName,
} from "../paths";

const SHA = "ab".repeat(32);

describe("path helpers", () => {
  test("join, base name and parent work with both separators", () => {
    expect(joinPath("/", "/a/b/", "c", "d.txt")).toBe("/a/b/c/d.txt");
    expect(joinPath("\\", "C:\\a", "b")).toBe("C:\\a\\b");
    expect(baseName("/a/b/Family.urahn/")).toBe("Family.urahn");
    expect(baseName("C:\\a\\Family.urahn")).toBe("Family.urahn");
    expect(parentPath("/a/b/Family.urahn")).toBe("/a/b");
    expect(parentPath("C:\\a\\Family.urahn")).toBe("C:\\a");
    expect(extensionOf("/x/Scan.JPG")).toBe("jpg");
    expect(extensionOf(".hidden")).toBe("");
  });
});

describe("sanitizeProjectName", () => {
  test("keeps ordinary names, including umlauts", () => {
    expect(sanitizeProjectName("  Familie Müller  ")).toBe("Familie Müller");
  });

  test("replaces characters that are invalid in file names", () => {
    expect(sanitizeProjectName('A/B\\C:D*E?"F<G>H|I')).toBe(
      "A B C D E F G H I"
    );
    expect(sanitizeProjectName("Line\nbreak\ttab\u0000")).toBe("Linebreaktab");
  });

  test("removes path separators, the suffix and trailing dots", () => {
    expect(sanitizeProjectName("../../etc")).toBe(".. etc");
    expect(sanitizeProjectName("Tree.urahn")).toBe("Tree");
    expect(sanitizeProjectName("Tree. . ")).toBe("Tree");
  });

  test("does not cut a character in half", () => {
    const name = `${"x".repeat(79)}\u{1F333}`;
    expect(sanitizeProjectName(name)).toBe("x".repeat(79));
  });

  test("falls back for empty and reserved names", () => {
    expect(sanitizeProjectName(" /// ")).toBe("Urahn");
    expect(sanitizeProjectName("CON")).toBe("CON project");
    expect(sanitizeProjectName("x".repeat(200))).toHaveLength(80);
  });
});

describe("uniqueProjectFolderName", () => {
  test("appends the suffix", () => {
    expect(uniqueProjectFolderName("Meier", [])).toBe("Meier.urahn");
  });

  test("counts up when the name is taken, ignoring case", () => {
    const existing = ["meier.urahn", "Meier 2.urahn", "Other.urahn"];
    expect(uniqueProjectFolderName("Meier", existing)).toBe("Meier 3.urahn");
  });

  test("recognises and names project folders", () => {
    expect(isProjectFolderName("Meier.urahn")).toBe(true);
    expect(isProjectFolderName(".urahn")).toBe(false);
    expect(isProjectFolderName("Meier.zip")).toBe(false);
    expect(projectNameFromFolder("/docs/Urahn/Meier 2.urahn")).toBe("Meier 2");
  });
});

describe("media paths", () => {
  test("uses media/<2 hex>/<sha256>.<ext>", () => {
    expect(mediaPathSegments({ extension: "JPG", sha256: SHA })).toEqual([
      "media",
      "ab",
      `${SHA}.jpg`,
    ]);
  });

  test("rejects refs that could escape the project folder", () => {
    expect(() =>
      mediaPathSegments({ extension: "jpg", sha256: "../../secret" })
    ).toThrow("Invalid media hash");
    expect(() =>
      mediaPathSegments({ extension: "jpg/../x", sha256: SHA })
    ).toThrow("Invalid media file extension");
  });

  test("parses file names back into refs", () => {
    expect(parseMediaFileName(`${SHA}.webp`)).toEqual({
      extension: "webp",
      sha256: SHA,
    });
    expect(parseMediaFileName(".DS_Store")).toBeNull();
    expect(parseMediaFileName(SHA)).toBeNull();
  });
});
