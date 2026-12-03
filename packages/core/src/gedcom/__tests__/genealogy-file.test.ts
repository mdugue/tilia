import { expect, test } from "bun:test";

import { zipSync } from "fflate";

import { isGenealogyFile } from "../index.ts";

const enc = (s: string) => new TextEncoder().encode(s);
test("isGenealogyFile tells a family file from anything else", () => {
  expect(isGenealogyFile(enc("0 HEAD\n1 CHAR UTF-8\n0 TRLR\n"))).toBe(true);
  expect(isGenealogyFile(enc("﻿\r\n0 HEAD\r\n"))).toBe(true);
  expect(isGenealogyFile(enc("0 @I1@ INDI\n"))).toBe(true);
  expect(isGenealogyFile(enc("Hello world\n"))).toBe(false);
  expect(
    isGenealogyFile(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70]))
  ).toBe(false);
  expect(isGenealogyFile(new Uint8Array())).toBe(false);
  expect(isGenealogyFile(zipSync({ "gedcom.ged": enc("0 HEAD\n") }))).toBe(
    true
  );
  expect(isGenealogyFile(zipSync({ "a.txt": enc("0 HEAD\n") }))).toBe(false);
  expect(isGenealogyFile(new Uint8Array([0x50, 0x4b, 3, 4, 1, 2, 3]))).toBe(
    false
  );
  // UTF-16 with a byte order mark: "0 HEAD" and a line feed.
  const u16 = new Uint8Array([
    0xff, 0xfe, 0x30, 0, 0x20, 0, 0x48, 0, 0x45, 0, 0x41, 0, 0x44, 0, 0x0a, 0,
  ]);
  expect(isGenealogyFile(u16)).toBe(true);
});
